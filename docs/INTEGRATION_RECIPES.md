# Integration Recipes

This document provides practical recipes for integrating the AI Test Suite Generator into various workflows and systems.

## Table of Contents

1. [CI/CD Integration](#cicd-integration)
2. [Webhook Integration](#webhook-integration)
3. [Custom Analyzers](#custom-analyzers)
4. [Custom Test Generators](#custom-test-generators)
5. [Storage Adapters](#storage-adapters)
6. [Monitoring Integration](#monitoring-integration)
7. [Slack/Discord Notifications](#slackdiscord-notifications)
8. [GitHub App Integration](#github-app-integration)

---

## CI/CD Integration

### GitHub Actions

Automatically generate tests on pull requests:

```yaml
# .github/workflows/generate-tests.yml
name: Generate Tests

on:
  pull_request:
    branches: [main]

jobs:
  generate-tests:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3

      - name: Generate Tests
        env:
          TEST_GEN_API_URL: ${{ secrets.TEST_GEN_API_URL }}
          TEST_GEN_API_KEY: ${{ secrets.TEST_GEN_API_KEY }}
        run: |
          # Create or update project
          PROJECT_ID=$(curl -X POST "$TEST_GEN_API_URL/api/projects" \
            -H "Authorization: Bearer $TEST_GEN_API_KEY" \
            -H "Content-Type: application/json" \
            -d '{
              "name": "${{ github.repository }}",
              "repoUrl": "${{ github.event.repository.clone_url }}",
              "language": "typescript"
            }' | jq -r '.data.id')

          # Trigger analysis
          SNAPSHOT_ID=$(curl -X POST "$TEST_GEN_API_URL/api/projects/$PROJECT_ID/analyze" \
            -H "Authorization: Bearer $TEST_GEN_API_KEY" \
            -H "Content-Type: application/json" \
            -d '{"branch": "${{ github.head_ref }}"}' \
            | jq -r '.data.id')

          # Create test generation job
          JOB_ID=$(curl -X POST "$TEST_GEN_API_URL/api/jobs" \
            -H "Authorization: Bearer $TEST_GEN_API_KEY" \
            -H "Content-Type: application/json" \
            -d '{
              "projectId": "'$PROJECT_ID'",
              "snapshotId": "'$SNAPSHOT_ID'",
              "type": "unit"
            }' | jq -r '.data.id')

          # Poll for completion
          while true; do
            STATUS=$(curl "$TEST_GEN_API_URL/api/jobs/$JOB_ID" \
              -H "Authorization: Bearer $TEST_GEN_API_KEY" \
              | jq -r '.data.status')

            if [ "$STATUS" = "completed" ]; then
              echo "Tests generated successfully"
              break
            elif [ "$STATUS" = "failed" ]; then
              echo "Test generation failed"
              exit 1
            fi

            sleep 10
          done

      - name: Commit generated tests
        run: |
          git config user.name "Test Generator Bot"
          git config user.email "bot@example.com"
          git add generated-tests/
          git commit -m "chore: auto-generated tests" || echo "No changes"
          git push
```

### GitLab CI

```yaml
# .gitlab-ci.yml
generate-tests:
  stage: test
  image: node:18
  script:
    - npm install -g @ai-test-suite-generator/cli
    - |
      testgen generate \
        --repo $CI_REPOSITORY_URL \
        --branch $CI_COMMIT_REF_NAME \
        --type unit \
        --output ./generated-tests
  artifacts:
    paths:
      - generated-tests/
    expire_in: 1 week
  only:
    - merge_requests
```

---

## Webhook Integration

### Setting up Domain Event Webhooks

Create a webhook handler that responds to domain events:

```typescript
// webhook-handler.ts
import { eventEmitter, ProjectCreatedEvent, JobCompletedEvent } from './lib/events/DomainEvents.js';
import fetch from 'node-fetch';

const WEBHOOK_URL = process.env.WEBHOOK_URL || 'https://your-webhook.com/api/events';

// Register webhook for all events
eventEmitter.on('project.created', async (event: ProjectCreatedEvent) => {
  await sendWebhook({
    event: 'project.created',
    timestamp: event.timestamp.toISOString(),
    data: event.data,
    metadata: event.metadata
  });
});

eventEmitter.on('job.completed', async (event: JobCompletedEvent) => {
  await sendWebhook({
    event: 'job.completed',
    timestamp: event.timestamp.toISOString(),
    data: event.data,
    metadata: event.metadata
  });
});

async function sendWebhook(payload: any) {
  try {
    const response = await fetch(WEBHOOK_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Webhook-Secret': process.env.WEBHOOK_SECRET || ''
      },
      body: JSON.stringify(payload)
    });

    if (!response.ok) {
      console.error('Webhook failed:', response.statusText);
    }
  } catch (error) {
    console.error('Webhook error:', error);
  }
}
```

### Receiving Webhooks

```typescript
// your-service/webhook-receiver.ts
import express from 'express';

const app = express();
app.use(express.json());

app.post('/api/events', (req, res) => {
  const { event, timestamp, data, metadata } = req.body;

  switch (event) {
    case 'job.completed':
      console.log('Tests generated:', data.resultPath);
      // Trigger your own workflow
      break;

    case 'job.failed':
      console.error('Test generation failed:', data.error);
      // Send alert
      break;
  }

  res.status(200).send({ received: true });
});

app.listen(3000);
```

---

## Custom Analyzers

### Implementing a Python Analyzer

```typescript
// analyzers/PythonAnalyzer.ts
import { ICodeAnalyzer } from '../lib/adapters/ICodeAnalyzer.js';
import { ProjectAnalysis, FunctionSignature, ClassInfo } from '../analyzer/types.js';
import { execSync } from 'child_process';
import * as fs from 'fs';
import * as path from 'path';

export class PythonAnalyzer implements ICodeAnalyzer {
  readonly language = 'python';
  private sourceFiles: string[] = [];

  addSourceFiles(pattern: string | string[]): void {
    const patterns = Array.isArray(pattern) ? pattern : [pattern];
    patterns.forEach(p => {
      // Use glob to find Python files
      const files = this.glob(p);
      this.sourceFiles.push(...files);
    });
  }

  analyzeProject(): ProjectAnalysis {
    const modules = this.sourceFiles.map(filePath => {
      // Use Python's ast module to parse
      const analysis = this.analyzePythonFile(filePath);
      return {
        filePath,
        functions: analysis.functions,
        classes: analysis.classes
      };
    });

    return {
      language: 'python',
      modules,
      analyzedAt: new Date()
    };
  }

  private analyzePythonFile(filePath: string): { functions: FunctionSignature[]; classes: ClassInfo[] } {
    // Use Python AST parser
    const script = `
import ast
import json
import sys

with open('${filePath}', 'r') as f:
    tree = ast.parse(f.read())

functions = []
classes = []

for node in ast.walk(tree):
    if isinstance(node, ast.FunctionDef):
        args = [arg.arg for arg in node.args.args]
        functions.append({
            'name': node.name,
            'parameters': args,
            'returnType': 'Any'  # Python doesn't always have type hints
        })
    elif isinstance(node, ast.ClassDef):
        methods = [m.name for m in node.body if isinstance(m, ast.FunctionDef)]
        classes.append({
            'name': node.name,
            'methods': methods
        })

print(json.dumps({'functions': functions, 'classes': classes}))
    `;

    const result = execSync(`python3 -c "${script}"`, { encoding: 'utf-8' });
    return JSON.parse(result);
  }

  private glob(pattern: string): string[] {
    // Implement glob matching or use a library
    return [];
  }

  canAnalyze(files: string[]): boolean {
    return files.some(f => f.endsWith('.py'));
  }
}
```

### Registering Custom Analyzer

```typescript
// src/server.ts
import { PythonAnalyzer } from './analyzers/PythonAnalyzer.js';

// Add to project analysis endpoint
if (project.language === 'python') {
  const analyzer = new PythonAnalyzer();
  analyzer.addSourceFiles(path.join(tempDir, '**/*.py'));
  const analysis = analyzer.analyzeProject();
  // ... create snapshot
}
```

---

## Custom Test Generators

### Template-Based Generator

```typescript
// generators/TemplateTestGenerator.ts
import { ITestGenerator } from '../lib/adapters/ITestGenerator.js';
import { FunctionSignature, ClassInfo } from '../analyzer/types.js';
import { TestGenerationOptions } from '../generator/test-generator.js';

export class TemplateTestGenerator implements ITestGenerator {
  readonly name = 'template';

  async generateFunctionTests(
    func: FunctionSignature,
    modulePath: string,
    options: TestGenerationOptions
  ): Promise<string> {
    const template = this.getTemplate(options.type);

    return template
      .replace('{{functionName}}', func.name)
      .replace('{{modulePath}}', modulePath)
      .replace('{{parameters}}', func.parameters.map(p => p.name).join(', '));
  }

  async generateClassTests(
    classInfo: ClassInfo,
    modulePath: string,
    options: TestGenerationOptions
  ): Promise<string> {
    const template = this.getClassTemplate(options.type);

    return template
      .replace('{{className}}', classInfo.name)
      .replace('{{modulePath}}', modulePath)
      .replace('{{methods}}', classInfo.methods.join(', '));
  }

  private getTemplate(type: string): string {
    const templates = {
      unit: `
describe('{{functionName}}', () => {
  it('should work correctly', () => {
    const result = {{functionName}}({{parameters}});
    expect(result).toBeDefined();
  });
});
`,
      integration: `
import { {{functionName}} } from '{{modulePath}}';

describe('{{functionName}} integration', () => {
  it('should integrate properly', async () => {
    const result = await {{functionName}}({{parameters}});
    expect(result).toBeTruthy();
  });
});
`
    };

    return templates[type] || templates.unit;
  }

  private getClassTemplate(type: string): string {
    return `
import { {{className}} } from '{{modulePath}}';

describe('{{className}}', () => {
  let instance: {{className}};

  beforeEach(() => {
    instance = new {{className}}();
  });

  it('should instantiate', () => {
    expect(instance).toBeDefined();
  });

  it('should have methods: {{methods}}', () => {
    expect(typeof instance.{{methods}}).toBe('function');
  });
});
`;
  }
}
```

---

## Storage Adapters

### S3 Storage Adapter

```typescript
// adapters/S3StorageAdapter.ts
import { IStorageAdapter } from '../lib/adapters/IStorageAdapter.js';
import { S3Client, PutObjectCommand, GetObjectCommand, DeleteObjectCommand, ListObjectsV2Command } from '@aws-sdk/client-s3';

export class S3StorageAdapter implements IStorageAdapter {
  readonly name = 'S3';
  private client: S3Client;
  private bucket: string;

  constructor(bucket: string, region: string = 'us-east-1') {
    this.bucket = bucket;
    this.client = new S3Client({ region });
  }

  async save(path: string, content: string): Promise<string> {
    const key = `generated-tests/${path}`;

    await this.client.send(new PutObjectCommand({
      Bucket: this.bucket,
      Key: key,
      Body: content,
      ContentType: 'text/plain'
    }));

    return `s3://${this.bucket}/${key}`;
  }

  async read(path: string): Promise<string> {
    const response = await this.client.send(new GetObjectCommand({
      Bucket: this.bucket,
      Key: `generated-tests/${path}`
    }));

    return await response.Body!.transformToString();
  }

  async delete(path: string): Promise<void> {
    await this.client.send(new DeleteObjectCommand({
      Bucket: this.bucket,
      Key: `generated-tests/${path}`
    }));
  }

  async exists(path: string): Promise<boolean> {
    try {
      await this.client.send(new GetObjectCommand({
        Bucket: this.bucket,
        Key: `generated-tests/${path}`
      }));
      return true;
    } catch {
      return false;
    }
  }

  async list(directory: string): Promise<string[]> {
    const response = await this.client.send(new ListObjectsV2Command({
      Bucket: this.bucket,
      Prefix: `generated-tests/${directory}`
    }));

    return response.Contents?.map(obj => obj.Key!.replace('generated-tests/', '')) || [];
  }
}
```

---

## Monitoring Integration

### Prometheus Exporter

```typescript
// monitoring/prometheus-exporter.ts
import { metrics } from '../lib/metrics.js';
import express from 'express';

const app = express();

app.get('/metrics', (req, res) => {
  const allMetrics = metrics.getMetrics();
  const lines: string[] = [];

  // Export counters
  for (const [key, value] of Object.entries(allMetrics.counters)) {
    lines.push(`# TYPE ${key} counter`);
    lines.push(`${key} ${value}`);
  }

  // Export gauges
  for (const [key, value] of Object.entries(allMetrics.gauges)) {
    lines.push(`# TYPE ${key} gauge`);
    lines.push(`${key} ${value}`);
  }

  // Export histograms
  for (const [key, values] of Object.entries(allMetrics.histograms)) {
    const sum = values.reduce((a, b) => a + b, 0);
    const count = values.length;
    lines.push(`# TYPE ${key} histogram`);
    lines.push(`${key}_sum ${sum}`);
    lines.push(`${key}_count ${count}`);
  }

  res.set('Content-Type', 'text/plain');
  res.send(lines.join('\n'));
});

app.listen(9090, () => {
  console.log('Prometheus exporter listening on :9090');
});
```

---

## Slack/Discord Notifications

### Slack Integration

```typescript
// integrations/slack.ts
import { eventEmitter, JobCompletedEvent, JobFailedEvent } from '../lib/events/DomainEvents.js';
import fetch from 'node-fetch';

const SLACK_WEBHOOK_URL = process.env.SLACK_WEBHOOK_URL;

eventEmitter.on('job.completed', async (event: JobCompletedEvent) => {
  await sendSlackMessage({
    text: '✅ Test Generation Completed',
    blocks: [
      {
        type: 'section',
        text: {
          type: 'mrkdwn',
          text: `*Project:* ${event.data.projectId}\n*Type:* ${event.data.type}\n*Duration:* ${event.data.duration}ms\n*Results:* ${event.data.resultPath}`
        }
      }
    ]
  });
});

eventEmitter.on('job.failed', async (event: JobFailedEvent) => {
  await sendSlackMessage({
    text: '❌ Test Generation Failed',
    blocks: [
      {
        type: 'section',
        text: {
          type: 'mrkdwn',
          text: `*Project:* ${event.data.projectId}\n*Error:* ${event.data.error}`
        }
      }
    ]
  });
});

async function sendSlackMessage(payload: any) {
  await fetch(SLACK_WEBHOOK_URL!, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
}
```

---

## GitHub App Integration

### Creating a GitHub App

```typescript
// integrations/github-app.ts
import { App } from '@octokit/app';
import { eventEmitter, JobCompletedEvent } from '../lib/events/DomainEvents.js';

const app = new App({
  appId: process.env.GITHUB_APP_ID!,
  privateKey: process.env.GITHUB_PRIVATE_KEY!
});

// Create PR with generated tests
eventEmitter.on('job.completed', async (event: JobCompletedEvent) => {
  const { projectId, resultPath } = event.data;

  // Get installation access token
  const installationId = await getInstallationId(projectId);
  const octokit = await app.getInstallationOctokit(installationId);

  // Create branch
  const branchName = `test-gen-${Date.now()}`;
  await octokit.git.createRef({
    owner: 'your-org',
    repo: 'your-repo',
    ref: `refs/heads/${branchName}`,
    sha: 'main-sha'
  });

  // Commit files
  // ... (read test files and commit)

  // Create PR
  await octokit.pulls.create({
    owner: 'your-org',
    repo: 'your-repo',
    title: 'Auto-generated tests',
    head: branchName,
    base: 'main',
    body: `Automatically generated tests for ${projectId}`
  });
});

async function getInstallationId(projectId: string): Promise<number> {
  // Look up installation ID from project metadata
  return 12345;
}
```

---

## Best Practices

1. **Error Handling**: Always wrap integrations in try-catch blocks
2. **Retries**: Implement exponential backoff for network calls
3. **Rate Limiting**: Respect third-party API rate limits
4. **Secrets Management**: Use environment variables or secret managers
5. **Logging**: Log all integration attempts and failures
6. **Monitoring**: Track integration success/failure metrics
7. **Testing**: Write integration tests with mocked external services
8. **Documentation**: Document all custom integrations

## Support

For more integration examples, visit our GitHub repository or join our Discord community.
