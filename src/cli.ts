#!/usr/bin/env node

import { Command } from 'commander';
import { config } from 'dotenv';
import { connectDB, disconnectDB } from './db/client.js';
import { ProjectService } from './services/project-service.js';
import { TypeScriptAnalyzer } from './analyzer/index.js';
import { TestGenerator } from './generator/index.js';
import simpleGit from 'simple-git';
import * as fs from 'fs/promises';
import * as path from 'path';
import { fileURLToPath } from 'url';
import { dirname } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

config();

const program = new Command();
const projectService = new ProjectService();

program
  .name('testsuite')
  .description('AI-powered test suite generator')
  .version('1.0.0');

// Command: testsuite init
program
  .command('init')
  .description('Create a new project')
  .requiredOption('-n, --name <name>', 'Project name')
  .requiredOption('-r, --repo <url>', 'Repository URL')
  .option('-l, --language <lang>', 'Programming language', 'typescript')
  .action(async (options) => {
    try {
      await connectDB();

      const project = await projectService.createProject({
        name: options.name,
        repoUrl: options.repo,
        language: options.language,
      });

      console.log('✓ Project created successfully!');
      console.log(`  ID: ${project.id}`);
      console.log(`  Name: ${project.name}`);
      console.log(`  Repository: ${project.repoUrl}`);
      console.log(`  Language: ${project.language}`);

      await disconnectDB();
    } catch (error) {
      console.error('✗ Error creating project:', error);
      process.exit(1);
    }
  });

// Command: testsuite list
program
  .command('list')
  .description('List all projects')
  .action(async () => {
    try {
      await connectDB();

      const projects = await projectService.listProjects();

      if (projects.length === 0) {
        console.log('No projects found. Create one with: testsuite init');
        return;
      }

      console.log('\nProjects:\n');
      projects.forEach((p: any) => {
        console.log(`ID: ${p.id}`);
        console.log(`  Name: ${p.name}`);
        console.log(`  Repository: ${p.repoUrl}`);
        console.log(`  Language: ${p.language}`);
        console.log(`  Snapshots: ${p._count.snapshots}`);
        console.log(`  Jobs: ${p._count.jobs}`);
        console.log(`  Created: ${p.createdAt.toISOString()}`);
        console.log('');
      });

      await disconnectDB();
    } catch (error) {
      console.error('✗ Error listing projects:', error);
      process.exit(1);
    }
  });

// Command: testsuite analyze
program
  .command('analyze')
  .description('Analyze a project repository')
  .argument('<project-id>', 'Project ID')
  .option('-b, --branch <branch>', 'Branch name', 'main')
  .action(async (projectId, options) => {
    try {
      await connectDB();

      const project = await projectService.getProject(projectId);
      if (!project) {
        console.error('✗ Project not found');
        process.exit(1);
      }

      console.log(`Analyzing project: ${project.name}`);
      console.log(`Repository: ${project.repoUrl}`);

      // Clone or pull repository
      const tempDir = path.join(process.cwd(), 'temp-repos', projectId);
      await fs.mkdir(tempDir, { recursive: true });

      const git = simpleGit();

      try {
        await fs.access(path.join(tempDir, '.git'));
        console.log('Repository exists, pulling latest changes...');
        await git.cwd(tempDir).pull();
      } catch {
        console.log('Cloning repository...');
        await git.clone(project.repoUrl, tempDir);
      }

      // Analyze the codebase
      console.log('Analyzing codebase...');

      if (project.language === 'typescript' || project.language === 'javascript') {
        const analyzer = new TypeScriptAnalyzer();

        // Look for tsconfig.json
        const tsConfigPath = path.join(tempDir, 'tsconfig.json');
        try {
          await fs.access(tsConfigPath);
          analyzer.addSourceFiles(path.join(tempDir, 'src/**/*.ts'));
        } catch {
          // No tsconfig, just add all .ts files
          analyzer.addSourceFiles(path.join(tempDir, '**/*.ts'));
        }

        const analysis = analyzer.analyzeProject();

        console.log(`\nAnalysis complete!`);
        console.log(`  Modules analyzed: ${analysis.modules.length}`);
        console.log(
          `  Functions found: ${analysis.modules.reduce((sum, m) => sum + m.functions.length, 0)}`
        );
        console.log(
          `  Classes found: ${analysis.modules.reduce((sum, m) => sum + m.classes.length, 0)}`
        );

        // Save snapshot
        const snapshot = await projectService.createSnapshot({
          projectId: project.id,
          refName: options.branch,
          analysis,
        });

        console.log(`\n✓ Snapshot created: ${snapshot.id}`);
      } else {
        console.error(`✗ Language ${project.language} not yet supported`);
        process.exit(1);
      }

      await disconnectDB();
    } catch (error) {
      console.error('✗ Error analyzing project:', error);
      process.exit(1);
    }
  });

// Command: testsuite generate
program
  .command('generate')
  .description('Generate tests for a project')
  .argument('<project-id>', 'Project ID')
  .option('-t, --type <type>', 'Test type (unit, integration, contract)', 'unit')
  .option('-s, --snapshot <id>', 'Snapshot ID (uses latest if not specified)')
  .action(async (projectId, options) => {
    try {
      await connectDB();

      const project = await projectService.getProject(projectId);
      if (!project) {
        console.error('✗ Project not found');
        process.exit(1);
      }

      // Get snapshot
      let snapshot;
      if (options.snapshot) {
        snapshot = await projectService.getSnapshot(options.snapshot);
      } else {
        // Get latest snapshot
        const snapshots = project.snapshots;
        if (snapshots.length === 0) {
          console.error('✗ No snapshots found. Run "testsuite analyze" first');
          process.exit(1);
        }
        snapshot = await projectService.getSnapshot(snapshots[0].id);
      }

      if (!snapshot) {
        console.error('✗ Snapshot not found');
        process.exit(1);
      }

      console.log(`Generating ${options.type} tests for project: ${project.name}`);

      // Create job
      const job = await projectService.createJob({
        projectId: project.id,
        snapshotId: snapshot.id,
        type: options.type,
      });

      await projectService.updateJobStatus(job.id, 'running');

      try {
        const apiKey = process.env.OPENAI_API_KEY;
        if (!apiKey) {
          throw new Error('OPENAI_API_KEY not set in environment');
        }

        const generator = new TestGenerator(apiKey);
        const analysis = snapshot.metaJson;

        const outputDir = path.join(process.cwd(), 'generated-tests', projectId, options.type);
        await fs.mkdir(outputDir, { recursive: true });

        let totalTests = 0;

        // Generate tests for each module
        for (const module of analysis.modules) {
          console.log(`\nProcessing ${module.filePath}...`);

          const testFileName = module.filePath
            .replace(/\.ts$/, '.test.ts')
            .replace(/\.js$/, '.test.js');

          const testFilePath = path.join(outputDir, testFileName);

          let testContent = `// Auto-generated tests for ${module.filePath}\n`;
          testContent += `// Generated at: ${new Date().toISOString()}\n\n`;

          // Generate tests for functions
          for (const func of module.functions) {
            console.log(`  Generating tests for function: ${func.name}`);
            const funcTests = await generator.generateFunctionTests(
              func,
              module.filePath,
              { type: options.type as any, outputDir }
            );
            testContent += funcTests + '\n\n';
            totalTests++;
          }

          // Generate tests for classes
          for (const classInfo of module.classes) {
            console.log(`  Generating tests for class: ${classInfo.name}`);
            const classTests = await generator.generateClassTests(
              classInfo,
              module.filePath,
              { type: options.type as any, outputDir }
            );
            testContent += classTests + '\n\n';
            totalTests++;
          }

          // Save test file
          const dir = path.dirname(testFilePath);
          await fs.mkdir(dir, { recursive: true });
          await fs.writeFile(testFilePath, testContent, 'utf-8');

          console.log(`  ✓ Saved to ${testFilePath}`);
        }

        await projectService.updateJobStatus(job.id, 'completed', outputDir);

        console.log(`\n✓ Test generation complete!`);
        console.log(`  Total test files generated: ${totalTests}`);
        console.log(`  Output directory: ${outputDir}`);
        console.log(`  Job ID: ${job.id}`);

      } catch (error: any) {
        await projectService.updateJobStatus(
          job.id,
          'failed',
          undefined,
          error.message
        );
        throw error;
      }

      await disconnectDB();
    } catch (error) {
      console.error('✗ Error generating tests:', error);
      process.exit(1);
    }
  });

// Command: testsuite jobs
program
  .command('jobs')
  .description('List test generation jobs')
  .option('-p, --project <id>', 'Filter by project ID')
  .action(async (options) => {
    try {
      await connectDB();

      const jobs = await projectService.listJobs(options.project);

      if (jobs.length === 0) {
        console.log('No jobs found');
        return;
      }

      console.log('\nTest Generation Jobs:\n');
      jobs.forEach((job: any) => {
        console.log(`ID: ${job.id}`);
        console.log(`  Project: ${job.project.name} (${job.projectId})`);
        console.log(`  Type: ${job.type}`);
        console.log(`  Status: ${job.status}`);
        console.log(`  Created: ${job.createdAt.toISOString()}`);
        if (job.finishedAt) {
          console.log(`  Finished: ${job.finishedAt.toISOString()}`);
        }
        if (job.resultPath) {
          console.log(`  Output: ${job.resultPath}`);
        }
        if (job.errorMsg) {
          console.log(`  Error: ${job.errorMsg}`);
        }
        console.log('');
      });

      await disconnectDB();
    } catch (error) {
      console.error('✗ Error listing jobs:', error);
      process.exit(1);
    }
  });

program.parse();
