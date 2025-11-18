import Fastify from 'fastify';
import cors from '@fastify/cors';
import { config } from 'dotenv';
import { connectDB, disconnectDB } from './db/client.js';
import { ProjectService } from './services/project-service.js';
import { TypeScriptAnalyzer } from './analyzer/index.js';
import { TestGenerator } from './generator/index.js';
import simpleGit from 'simple-git';
import * as fs from 'fs/promises';
import * as path from 'path';

config();

const fastify = Fastify({
  logger: true,
});

const projectService = new ProjectService();

// Enable CORS
await fastify.register(cors, {
  origin: true,
});

// Health check
fastify.get('/health', async () => {
  return { status: 'ok', timestamp: new Date().toISOString() };
});

// Projects endpoints
fastify.get('/api/projects', async (request, reply) => {
  try {
    const projects = await projectService.listProjects();
    return projects;
  } catch (error: any) {
    reply.status(500).send({ error: error.message });
  }
});

fastify.get<{ Params: { id: string } }>('/api/projects/:id', async (request, reply) => {
  try {
    const project = await projectService.getProject(request.params.id);
    if (!project) {
      return reply.status(404).send({ error: 'Project not found' });
    }
    return project;
  } catch (error: any) {
    reply.status(500).send({ error: error.message });
  }
});

fastify.post<{
  Body: { name: string; repoUrl: string; language: string };
}>('/api/projects', async (request, reply) => {
  try {
    const { name, repoUrl, language } = request.body;

    if (!name || !repoUrl) {
      return reply.status(400).send({ error: 'name and repoUrl are required' });
    }

    const project = await projectService.createProject({
      name,
      repoUrl,
      language: language || 'typescript',
    });

    return project;
  } catch (error: any) {
    reply.status(500).send({ error: error.message });
  }
});

fastify.delete<{ Params: { id: string } }>('/api/projects/:id', async (request, reply) => {
  try {
    await projectService.deleteProject(request.params.id);
    return { success: true };
  } catch (error: any) {
    reply.status(500).send({ error: error.message });
  }
});

// Snapshots endpoints
fastify.post<{
  Params: { id: string };
  Body: { branch?: string };
}>('/api/projects/:id/analyze', async (request, reply) => {
  try {
    const project = await projectService.getProject(request.params.id);
    if (!project) {
      return reply.status(404).send({ error: 'Project not found' });
    }

    const branch = request.body.branch || 'main';

    // Clone or pull repository
    const tempDir = path.join(process.cwd(), 'temp-repos', project.id);
    await fs.mkdir(tempDir, { recursive: true });

    const git = simpleGit();

    try {
      await fs.access(path.join(tempDir, '.git'));
      await git.cwd(tempDir).pull();
    } catch {
      await git.clone(project.repoUrl, tempDir);
    }

    // Analyze the codebase
    if (project.language === 'typescript' || project.language === 'javascript') {
      const analyzer = new TypeScriptAnalyzer();

      const tsConfigPath = path.join(tempDir, 'tsconfig.json');
      try {
        await fs.access(tsConfigPath);
        analyzer.addSourceFiles(path.join(tempDir, 'src/**/*.ts'));
      } catch {
        analyzer.addSourceFiles(path.join(tempDir, '**/*.ts'));
      }

      const analysis = analyzer.analyzeProject();

      const snapshot = await projectService.createSnapshot({
        projectId: project.id,
        refName: branch,
        analysis,
      });

      return snapshot;
    } else {
      return reply.status(400).send({ error: `Language ${project.language} not supported` });
    }
  } catch (error: any) {
    reply.status(500).send({ error: error.message });
  }
});

// Jobs endpoints
fastify.get('/api/jobs', async (request, reply) => {
  try {
    const jobs = await projectService.listJobs();
    return jobs;
  } catch (error: any) {
    reply.status(500).send({ error: error.message });
  }
});

fastify.get<{ Params: { id: string } }>('/api/jobs/:id', async (request, reply) => {
  try {
    const job = await projectService.getJob(request.params.id);
    if (!job) {
      return reply.status(404).send({ error: 'Job not found' });
    }
    return job;
  } catch (error: any) {
    reply.status(500).send({ error: error.message });
  }
});

fastify.post<{
  Body: { projectId: string; snapshotId?: string; type: string };
}>('/api/jobs', async (request, reply) => {
  try {
    const { projectId, snapshotId, type } = request.body;

    if (!projectId || !type) {
      return reply.status(400).send({ error: 'projectId and type are required' });
    }

    const project = await projectService.getProject(projectId);
    if (!project) {
      return reply.status(404).send({ error: 'Project not found' });
    }

    let finalSnapshotId = snapshotId;
    if (!finalSnapshotId) {
      const snapshots = project.snapshots;
      if (snapshots.length === 0) {
        return reply.status(400).send({ error: 'No snapshots found. Analyze the project first.' });
      }
      finalSnapshotId = snapshots[0].id;
    }

    if (!finalSnapshotId) {
      return reply.status(400).send({ error: 'Snapshot ID is required' });
    }

    const job = await projectService.createJob({
      projectId,
      snapshotId: finalSnapshotId,
      type,
    });

    // Run generation in background
    void generateTestsInBackground(job.id, projectId, finalSnapshotId, type);

    return job;
  } catch (error: any) {
    reply.status(500).send({ error: error.message });
  }
});

async function generateTestsInBackground(
  jobId: string,
  projectId: string,
  snapshotId: string,
  type: string
) {
  try {
    await projectService.updateJobStatus(jobId, 'running');

    const snapshot = await projectService.getSnapshot(snapshotId);
    if (!snapshot) {
      throw new Error('Snapshot not found');
    }

    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) {
      throw new Error('OPENAI_API_KEY not set');
    }

    const generator = new TestGenerator(apiKey);
    const analysis = snapshot.metaJson;

    const outputDir = path.join(process.cwd(), 'generated-tests', projectId, type);
    await fs.mkdir(outputDir, { recursive: true });

    // Generate tests for each module
    for (const module of analysis.modules) {
      const testFileName = module.filePath
        .replace(/\.ts$/, '.test.ts')
        .replace(/\.js$/, '.test.js');

      const testFilePath = path.join(outputDir, testFileName);

      let testContent = `// Auto-generated tests for ${module.filePath}\n`;
      testContent += `// Generated at: ${new Date().toISOString()}\n\n`;

      // Generate tests for functions
      for (const func of module.functions) {
        const funcTests = await generator.generateFunctionTests(
          func,
          module.filePath,
          { type: type as any, outputDir }
        );
        testContent += funcTests + '\n\n';
      }

      // Generate tests for classes
      for (const classInfo of module.classes) {
        const classTests = await generator.generateClassTests(
          classInfo,
          module.filePath,
          { type: type as any, outputDir }
        );
        testContent += classTests + '\n\n';
      }

      // Save test file
      const dir = path.dirname(testFilePath);
      await fs.mkdir(dir, { recursive: true });
      await fs.writeFile(testFilePath, testContent, 'utf-8');
    }

    await projectService.updateJobStatus(jobId, 'completed', outputDir);
  } catch (error: any) {
    await projectService.updateJobStatus(jobId, 'failed', undefined, error.message);
  }
}

// Startup
const start = async () => {
  try {
    await connectDB();

    const port = parseInt(process.env.PORT || '3001', 10);
    await fastify.listen({ port, host: '0.0.0.0' });

    console.log(`Server running on http://localhost:${port}`);
  } catch (err) {
    fastify.log.error(err);
    process.exit(1);
  }
};

// Shutdown
const shutdown = async () => {
  await disconnectDB();
  await fastify.close();
  process.exit(0);
};

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);

start();
