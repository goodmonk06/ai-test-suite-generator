import { PrismaClient } from '../src/generated/prisma/index.js';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Seeding database...');

  // Clean existing data
  await prisma.testGenerationJob.deleteMany();
  await prisma.sourceSnapshot.deleteMany();
  await prisma.project.deleteMany();

  // Create demo projects
  const project1 = await prisma.project.create({
    data: {
      name: 'Example TypeScript Library',
      repoUrl: 'https://github.com/example/ts-library',
      language: 'typescript',
    },
  });

  const project2 = await prisma.project.create({
    data: {
      name: 'Math Utils Package',
      repoUrl: 'https://github.com/example/math-utils',
      language: 'typescript',
    },
  });

  const project3 = await prisma.project.create({
    data: {
      name: 'String Helpers',
      repoUrl: 'https://github.com/example/string-helpers',
      language: 'javascript',
    },
  });

  console.log(`✅ Created ${3} projects`);

  // Create snapshots
  const snapshot1 = await prisma.sourceSnapshot.create({
    data: {
      projectId: project1.id,
      refName: 'main',
      metaJson: JSON.stringify({
        language: 'typescript',
        modules: [
          {
            filePath: 'src/calculator.ts',
            functions: [
              {
                name: 'add',
                parameters: [
                  { name: 'a', type: 'number' },
                  { name: 'b', type: 'number' },
                ],
                returnType: 'number',
                isAsync: false,
                isExported: true,
                sourceCode: 'export function add(a: number, b: number): number { return a + b; }',
              },
            ],
            classes: [],
          },
        ],
        analyzedAt: new Date(),
      }),
    },
  });

  const snapshot2 = await prisma.sourceSnapshot.create({
    data: {
      projectId: project2.id,
      refName: 'main',
      metaJson: JSON.stringify({
        language: 'typescript',
        modules: [
          {
            filePath: 'src/math.ts',
            functions: [
              {
                name: 'multiply',
                parameters: [
                  { name: 'x', type: 'number' },
                  { name: 'y', type: 'number' },
                ],
                returnType: 'number',
                isAsync: false,
                isExported: true,
                sourceCode: 'export function multiply(x: number, y: number): number { return x * y; }',
              },
            ],
            classes: [],
          },
        ],
        analyzedAt: new Date(),
      }),
    },
  });

  console.log(`✅ Created ${2} snapshots`);

  // Create jobs
  const job1 = await prisma.testGenerationJob.create({
    data: {
      projectId: project1.id,
      snapshotId: snapshot1.id,
      type: 'unit',
      status: 'completed',
      finishedAt: new Date(),
      resultPath: 'generated-tests/demo/unit',
    },
  });

  const job2 = await prisma.testGenerationJob.create({
    data: {
      projectId: project1.id,
      snapshotId: snapshot1.id,
      type: 'integration',
      status: 'running',
    },
  });

  const job3 = await prisma.testGenerationJob.create({
    data: {
      projectId: project2.id,
      snapshotId: snapshot2.id,
      type: 'unit',
      status: 'pending',
    },
  });

  const job4 = await prisma.testGenerationJob.create({
    data: {
      projectId: project2.id,
      snapshotId: snapshot2.id,
      type: 'contract',
      status: 'failed',
      finishedAt: new Date(),
      errorMsg: 'OpenAI API rate limit exceeded',
    },
  });

  console.log(`✅ Created ${4} test generation jobs`);

  console.log('\n🎉 Seeding completed successfully!');
  console.log('\nDemo data:');
  console.log(`  - ${3} projects`);
  console.log(`  - ${2} code snapshots`);
  console.log(`  - ${4} test generation jobs (various statuses)`);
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
