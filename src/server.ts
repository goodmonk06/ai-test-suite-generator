import Fastify from 'fastify';
import cors from '@fastify/cors';
import { config } from 'dotenv';
import { connectDB, disconnectDB } from './db/client.js';
import { ProjectService } from './services/project-service.js';
import { TestTemplateService } from './services/test-template-service.js';
import { AnalysisRuleService } from './services/analysis-rule-service.js';
import { TypeScriptAnalyzer } from './analyzer/index.js';
import { TestGenerator } from './generator/index.js';
import simpleGit from 'simple-git';
import * as fs from 'fs/promises';
import * as path from 'path';
import {
  createProjectSchema,
  updateProjectSchema,
  projectIdSchema,
  analyzeProjectSchema,
  createJobSchema,
  createTestTemplateSchema,
  updateTestTemplateSchema,
  createAnalysisRuleSchema,
  updateAnalysisRuleSchema,
} from './validation/schemas.js';
import { handleError, formatSuccess, NotFoundError } from './utils/errors.js';

config();

const fastify = Fastify({
  logger: true,
});

const projectService = new ProjectService();
const templateService = new TestTemplateService();
const ruleService = new AnalysisRuleService();

// Enable CORS
await fastify.register(cors, {
  origin: true,
});

// Health check
fastify.get('/health', async () => {
  return formatSuccess({ status: 'ok', timestamp: new Date().toISOString() });
});

// Projects endpoints
fastify.get('/api/projects', async (request, reply) => {
  try {
    const projects = await projectService.listProjects();
    return formatSuccess(projects);
  } catch (error) {
    return handleError(error, reply);
  }
});

fastify.get<{ Params: { id: string } }>('/api/projects/:id', async (request, reply) => {
  try {
    const { id } = projectIdSchema.parse(request.params);
    const project = await projectService.getProject(id);
    if (!project) {
      throw new NotFoundError('Project');
    }
    return formatSuccess(project);
  } catch (error) {
    return handleError(error, reply);
  }
});

fastify.post('/api/projects', async (request, reply) => {
  try {
    const data = createProjectSchema.parse(request.body);
    const project = await projectService.createProject(data);
    return formatSuccess(project);
  } catch (error) {
    return handleError(error, reply);
  }
});

fastify.patch<{ Params: { id: string } }>('/api/projects/:id', async (request, reply) => {
  try {
    const { id } = projectIdSchema.parse(request.params);
    const data = updateProjectSchema.parse(request.body);

    const project = await projectService.updateProject(id, data);
    if (!project) {
      throw new NotFoundError('Project');
    }
    return formatSuccess(project);
  } catch (error) {
    return handleError(error, reply);
  }
});

fastify.delete<{ Params: { id: string } }>('/api/projects/:id', async (request, reply) => {
  try {
    const { id } = projectIdSchema.parse(request.params);
    await projectService.deleteProject(id);
    return formatSuccess({ deleted: true });
  } catch (error) {
    return handleError(error, reply);
  }
});

// Snapshots endpoints
fastify.post<{
  Params: { id: string };
}>('/api/projects/:id/analyze', async (request, reply) => {
  try {
    const { id } = projectIdSchema.parse(request.params);
    const { branch } = analyzeProjectSchema.parse(request.body);

    const project = await projectService.getProject(id);
    if (!project) {
      throw new NotFoundError('Project');
    }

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

      return formatSuccess(snapshot);
    } else {
      throw new Error(`Language ${project.language} not supported`);
    }
  } catch (error) {
    return handleError(error, reply);
  }
});

// Jobs endpoints
fastify.get('/api/jobs', async (request, reply) => {
  try {
    const jobs = await projectService.listJobs();
    return formatSuccess(jobs);
  } catch (error) {
    return handleError(error, reply);
  }
});

fastify.get<{ Params: { id: string } }>('/api/jobs/:id', async (request, reply) => {
  try {
    const { id } = projectIdSchema.parse(request.params);
    const job = await projectService.getJob(id);
    if (!job) {
      throw new NotFoundError('Job');
    }
    return formatSuccess(job);
  } catch (error) {
    return handleError(error, reply);
  }
});

fastify.post('/api/jobs', async (request, reply) => {
  try {
    const data = createJobSchema.parse(request.body);

    const project = await projectService.getProject(data.projectId);
    if (!project) {
      throw new NotFoundError('Project');
    }

    let finalSnapshotId = data.snapshotId;
    if (!finalSnapshotId) {
      const snapshots = project.snapshots;
      if (snapshots.length === 0) {
        throw new Error('No snapshots found. Analyze the project first.');
      }
      finalSnapshotId = snapshots[0].id;
    }

    const job = await projectService.createJob({
      projectId: data.projectId,
      snapshotId: finalSnapshotId,
      type: data.type,
    });

    // Run generation in background
    void generateTestsInBackground(job.id, data.projectId, finalSnapshotId, data.type);

    return formatSuccess(job);
  } catch (error) {
    return handleError(error, reply);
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

// TestTemplate endpoints
fastify.get('/api/templates', async (request, reply) => {
  try {
    const templates = await templateService.listTemplates();
    return formatSuccess(templates);
  } catch (error) {
    return handleError(error, reply);
  }
});

fastify.get<{ Params: { id: string } }>('/api/templates/:id', async (request, reply) => {
  try {
    const { id } = projectIdSchema.parse(request.params);
    const template = await templateService.getTemplate(id);
    if (!template) {
      throw new NotFoundError('Template');
    }
    return formatSuccess(template);
  } catch (error) {
    return handleError(error, reply);
  }
});

fastify.post('/api/templates', async (request, reply) => {
  try {
    const data = createTestTemplateSchema.parse(request.body);
    const template = await templateService.createTemplate(data);
    return formatSuccess(template);
  } catch (error) {
    return handleError(error, reply);
  }
});

fastify.patch<{ Params: { id: string } }>('/api/templates/:id', async (request, reply) => {
  try {
    const { id } = projectIdSchema.parse(request.params);
    const data = updateTestTemplateSchema.parse(request.body);
    const template = await templateService.updateTemplate(id, data);
    if (!template) {
      throw new NotFoundError('Template');
    }
    return formatSuccess(template);
  } catch (error) {
    return handleError(error, reply);
  }
});

fastify.delete<{ Params: { id: string } }>('/api/templates/:id', async (request, reply) => {
  try {
    const { id } = projectIdSchema.parse(request.params);
    await templateService.deleteTemplate(id);
    return formatSuccess({ deleted: true });
  } catch (error) {
    return handleError(error, reply);
  }
});

// AnalysisRule endpoints
fastify.get('/api/rules', async (request, reply) => {
  try {
    const rules = await ruleService.listRules();
    return formatSuccess(rules);
  } catch (error) {
    return handleError(error, reply);
  }
});

fastify.get<{ Params: { id: string } }>('/api/rules/:id', async (request, reply) => {
  try {
    const { id } = projectIdSchema.parse(request.params);
    const rule = await ruleService.getRule(id);
    if (!rule) {
      throw new NotFoundError('Rule');
    }
    return formatSuccess(rule);
  } catch (error) {
    return handleError(error, reply);
  }
});

fastify.post('/api/rules', async (request, reply) => {
  try {
    const data = createAnalysisRuleSchema.parse(request.body);
    const rule = await ruleService.createRule(data);
    return formatSuccess(rule);
  } catch (error) {
    return handleError(error, reply);
  }
});

fastify.patch<{ Params: { id: string } }>('/api/rules/:id', async (request, reply) => {
  try {
    const { id } = projectIdSchema.parse(request.params);
    const data = updateAnalysisRuleSchema.parse(request.body);
    const rule = await ruleService.updateRule(id, data);
    if (!rule) {
      throw new NotFoundError('Rule');
    }
    return formatSuccess(rule);
  } catch (error) {
    return handleError(error, reply);
  }
});

fastify.delete<{ Params: { id: string } }>('/api/rules/:id', async (request, reply) => {
  try {
    const { id } = projectIdSchema.parse(request.params);
    await ruleService.deleteRule(id);
    return formatSuccess({ deleted: true });
  } catch (error) {
    return handleError(error, reply);
  }
});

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
