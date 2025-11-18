import { PrismaClient } from '../src/generated/prisma/index.js';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Seeding database with comprehensive Phase 3 data...\n');

  // Clean existing data
  console.log('Cleaning existing data...');
  await prisma.auditLog.deleteMany();
  await prisma.projectTag.deleteMany();
  await prisma.testGenerationJob.deleteMany();
  await prisma.sourceSnapshot.deleteMany();
  await prisma.analysisRule.deleteMany();
  await prisma.testTemplate.deleteMany();
  await prisma.project.deleteMany();
  await prisma.apiKey.deleteMany();
  await prisma.user.deleteMany();
  await prisma.team.deleteMany();

  // Teams & Users
  console.log('\n📊 Creating teams and users...');
  const team1 = await prisma.team.create({
    data: {
      name: 'Engineering Team',
      slug: 'engineering',
      plan: 'pro',
      settings: JSON.stringify({ notifications: true, autoAnalyze: false }),
    },
  });

  const user1 = await prisma.user.create({
    data: {
      email: 'alice@example.com',
      name: 'Alice Developer',
      role: 'admin',
      teamId: team1.id,
    },
  });

  const user2 = await prisma.user.create({
    data: {
      email: 'bob@example.com',
      name: 'Bob Tester',
      role: 'user',
      teamId: team1.id,
    },
  });

  console.log(`✅ Created 1 team and 2 users`);

  // Test Templates
  console.log('\n📝 Creating test templates...');
  const template1 = await prisma.testTemplate.create({
    data: {
      name: 'Jest Unit Test - Standard',
      description: 'Standard Jest unit test template with comprehensive coverage',
      framework: 'jest',
      language: 'typescript',
      isPublic: true,
      template: `describe('{{functionName}}', () => {
  it('should handle happy path', () => {
    expect({{functionName}}(validInput)).toBe(expectedOutput);
  });
});`,
      variables: JSON.stringify([
        { name: 'functionName', description: 'Name of the function to test' },
      ]),
    },
  });

  const template2 = await prisma.testTemplate.create({
    data: {
      name: 'Vitest Integration Test',
      description: 'Integration test template for Vitest',
      framework: 'vitest',
      language: 'typescript',
      isPublic: true,
      template: `import { describe, it, expect } from 'vitest';
describe('{{className}}', () => {
  it('should integrate with dependencies', async () => {
    const instance = new {{className}}();
    expect(instance).toBeDefined();
  });
});`,
      variables: JSON.stringify([{ name: 'className', description: 'Class name' }]),
    },
  });

  console.log(`✅ Created 2 test templates`);

  // Analysis Rules
  console.log('\n📐 Creating analysis rules...');
  await prisma.analysisRule.createMany({
    data: [
      {
        name: 'Exclude Private Methods',
        description: 'Skip analysis of private methods',
        ruleType: 'exclusion',
        config: JSON.stringify({ pattern: '^_', scope: 'methods' }),
        priority: 100,
      },
      {
        name: 'Complexity Threshold',
        description: 'Generate tests for complex functions only',
        ruleType: 'complexity',
        config: JSON.stringify({ minComplexity: 5 }),
        priority: 200,
      },
    ],
  });

  console.log(`✅ Created 2 analysis rules`);

  // Projects
  console.log('\n🚀 Creating projects...');
  const project1 = await prisma.project.create({
    data: {
      name: 'E-Commerce API',
      repoUrl: 'https://github.com/example/ecommerce-api',
      language: 'typescript',
      description: 'REST API for e-commerce platform',
      status: 'active',
      priority: 'high',
      userId: user1.id,
      teamId: team1.id,
    },
  });

  const project2 = await prisma.project.create({
    data: {
      name: 'Auth Service',
      repoUrl: 'https://github.com/example/auth-service',
      language: 'typescript',
      description: 'Authentication microservice',
      status: 'active',
      priority: 'high',
      userId: user1.id,
      teamId: team1.id,
    },
  });

  const project3 = await prisma.project.create({
    data: {
      name: 'Data Pipeline',
      repoUrl: 'https://github.com/example/data-pipeline',
      language: 'python',
      description: 'ETL pipeline',
      status: 'active',
      priority: 'medium',
      userId: user2.id,
      teamId: team1.id,
    },
  });

  console.log(`✅ Created 3 projects`);

  // Project Tags
  console.log('\n🏷️  Creating project tags...');
  await prisma.projectTag.createMany({
    data: [
      { projectId: project1.id, name: 'production', color: '#EF4444' },
      { projectId: project1.id, name: 'critical', color: '#F59E0B' },
      { projectId: project2.id, name: 'security', color: '#10B981' },
      { projectId: project3.id, name: 'data', color: '#8B5CF6' },
    ],
  });

  console.log(`✅ Created 4 project tags`);

  // Snapshots
  console.log('\n📸 Creating source snapshots...');
  const snapshot1 = await prisma.sourceSnapshot.create({
    data: {
      projectId: project1.id,
      refName: 'main',
      commitHash: 'abc123',
      metaJson: JSON.stringify({
        language: 'typescript',
        modules: [
          {
            filePath: 'src/product.ts',
            functions: [{ name: 'getProducts', parameters: [], returnType: 'Promise<Product[]>' }],
            classes: [],
          },
        ],
        analyzedAt: new Date(),
      }),
      summary: JSON.stringify({ totalModules: 1, totalFunctions: 1 }),
    },
  });

  const snapshot2 = await prisma.sourceSnapshot.create({
    data: {
      projectId: project2.id,
      refName: 'develop',
      metaJson: JSON.stringify({
        language: 'typescript',
        modules: [{ filePath: 'src/auth.ts', functions: [], classes: [] }],
        analyzedAt: new Date(),
      }),
      summary: JSON.stringify({ totalModules: 1 }),
    },
  });

  console.log(`✅ Created 2 snapshots`);

  // Jobs
  console.log('\n⚙️  Creating test generation jobs...');
  await prisma.testGenerationJob.createMany({
    data: [
      {
        projectId: project1.id,
        snapshotId: snapshot1.id,
        templateId: template1.id,
        type: 'unit',
        status: 'completed',
        priority: 'high',
        startedAt: new Date(Date.now() - 3600000),
        finishedAt: new Date(Date.now() - 3000000),
        resultPath: 'generated-tests/ecommerce/unit',
      },
      {
        projectId: project1.id,
        snapshotId: snapshot1.id,
        type: 'integration',
        status: 'running',
        priority: 'normal',
        startedAt: new Date(),
      },
      {
        projectId: project2.id,
        snapshotId: snapshot2.id,
        type: 'unit',
        status: 'pending',
        priority: 'normal',
      },
      {
        projectId: project2.id,
        snapshotId: snapshot2.id,
        type: 'contract',
        status: 'failed',
        retryCount: 2,
        finishedAt: new Date(),
        errorMsg: 'OpenAI API rate limit exceeded',
      },
    ],
  });

  console.log(`✅ Created 4 test generation jobs`);

  console.log('\n🎉 Seeding completed successfully!\n');
  console.log('Demo data:');
  console.log(`  - 1 team with 2 users`);
  console.log(`  - 2 test templates`);
  console.log(`  - 2 analysis rules`);
  console.log(`  - 3 projects with 4 tags`);
  console.log(`  - 2 source snapshots`);
  console.log(`  - 4 test generation jobs`);
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (e) => {
    console.error('❌ Error seeding database:', e);
    await prisma.$disconnect();
    process.exit(1);
  });
