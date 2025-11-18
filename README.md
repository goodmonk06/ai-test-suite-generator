# 🤖 AI Test Suite Generator

An intelligent tool that analyzes your codebase and automatically generates comprehensive test suites using OpenAI's GPT models. Supports unit tests, integration tests, and contract tests for HTTP APIs.

## 🌟 Features

- **Automated Code Analysis**: Uses TypeScript compiler API (ts-morph) to extract functions, classes, and methods
- **AI-Powered Test Generation**: Leverages OpenAI GPT-4 to generate comprehensive test cases
- **Multiple Test Types**: Supports unit, integration, and contract tests
- **Database Persistence**: Stores projects, snapshots, and generation jobs in PostgreSQL
- **CLI Interface**: Easy-to-use command-line tool
- **Web UI**: Simple web interface for managing projects and monitoring jobs
- **REST API**: Fastify-based backend for programmatic access

## 🏗️ Architecture

```
┌─────────────┐
│   Web UI    │
│  (React)    │
└─────┬───────┘
      │
┌─────▼───────┐     ┌──────────────┐
│  Fastify    │────▶│  PostgreSQL  │
│   Server    │     │  (Prisma)    │
└─────┬───────┘     └──────────────┘
      │
┌─────▼───────┐     ┌──────────────┐
│     CLI     │────▶│   OpenAI     │
│ (Commander) │     │   GPT-4      │
└─────────────┘     └──────────────┘
      │
┌─────▼───────┐
│  Analyzer   │
│  (ts-morph) │
└─────────────┘
```

## 📋 Prerequisites

- Node.js 18+
- PostgreSQL database
- OpenAI API key

## 🚀 Quick Start

### 1. Install Dependencies

```bash
npm install
```

### 2. Set Up Database

Start PostgreSQL using Docker:

```bash
docker-compose up -d
```

Create `.env` file:

```bash
cp .env.example .env
```

Edit `.env` and add your OpenAI API key:

```env
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/testsuite?schema=public"
OPENAI_API_KEY="your-openai-api-key-here"
PORT=3001
```

### 3. Run Migrations

```bash
npm run db:generate
npm run db:migrate
```

### 4. Build the Project

```bash
npm run build
```

## 💻 Usage

### CLI Commands

#### Initialize a Project

```bash
npm run cli init -- -n "My Library" -r "https://github.com/user/repo" -l typescript
```

Options:
- `-n, --name <name>`: Project name (required)
- `-r, --repo <url>`: Repository URL (required)
- `-l, --language <lang>`: Programming language (default: typescript)

#### List Projects

```bash
npm run cli list
```

#### Analyze a Project

```bash
npm run cli analyze <project-id> --branch main
```

This command:
1. Clones the repository (or pulls if already cloned)
2. Analyzes the codebase using ts-morph
3. Extracts all exported functions and classes
4. Creates a snapshot in the database

#### Generate Tests

```bash
npm run cli generate <project-id> --type unit
```

Options:
- `--type <type>`: Test type - `unit`, `integration`, or `contract` (default: unit)
- `--snapshot <id>`: Specific snapshot ID (uses latest if not specified)

This command:
1. Retrieves the code analysis from the snapshot
2. For each function and class, generates test cases using OpenAI
3. Saves generated tests to `./generated-tests/<project-id>/<type>/`
4. Updates job status in database

#### List Jobs

```bash
npm run cli jobs
npm run cli jobs --project <project-id>
```

### Web UI

Start the backend server:

```bash
npm run dev
```

Open `web/index.html` in your browser (or serve it with any static server):

```bash
npx serve web
```

The UI allows you to:
- Create and manage projects
- Trigger analysis and test generation
- Monitor job status
- View generated test locations

### API Endpoints

Start the server:

```bash
npm start
```

#### Projects

- `GET /api/projects` - List all projects
- `GET /api/projects/:id` - Get project by ID
- `POST /api/projects` - Create new project
  ```json
  {
    "name": "Project Name",
    "repoUrl": "https://github.com/user/repo",
    "language": "typescript"
  }
  ```
- `DELETE /api/projects/:id` - Delete project

#### Analysis

- `POST /api/projects/:id/analyze` - Analyze project
  ```json
  {
    "branch": "main"
  }
  ```

#### Jobs

- `GET /api/jobs` - List all jobs
- `GET /api/jobs/:id` - Get job by ID
- `POST /api/jobs` - Create and start test generation job
  ```json
  {
    "projectId": "project-id",
    "snapshotId": "snapshot-id",
    "type": "unit"
  }
  ```

## 📝 Example Workflow

Let's generate tests for a sample TypeScript library:

### 1. Create a Project

```bash
npm run cli init -- -n "Math Utils" -r "https://github.com/example/math-utils" -l typescript
```

Output:
```
✓ Project created successfully!
  ID: clxxx...
  Name: Math Utils
  Repository: https://github.com/example/math-utils
  Language: typescript
```

### 2. Analyze the Code

```bash
npm run cli analyze clxxx...
```

Output:
```
Analyzing project: Math Utils
Repository: https://github.com/example/math-utils
Cloning repository...
Analyzing codebase...

Analysis complete!
  Modules analyzed: 5
  Functions found: 12
  Classes found: 3

✓ Snapshot created: clyyy...
```

### 3. Generate Unit Tests

```bash
npm run cli generate clxxx... --type unit
```

Output:
```
Generating unit tests for project: Math Utils

Processing src/calculator.ts...
  Generating tests for function: add
  Generating tests for function: subtract
  ✓ Saved to generated-tests/clxxx.../unit/src/calculator.test.ts

Processing src/geometry/circle.ts...
  Generating tests for class: Circle
  ✓ Saved to generated-tests/clxxx.../unit/src/geometry/circle.test.ts

✓ Test generation complete!
  Total test files generated: 5
  Output directory: generated-tests/clxxx.../unit
  Job ID: clzzz...
```

### 4. Review Generated Tests

```typescript
// generated-tests/clxxx.../unit/src/calculator.test.ts
// Auto-generated tests for src/calculator.ts

import { add, subtract } from '../../../temp-repos/clxxx.../src/calculator';

describe('add', () => {
  it('should add two positive numbers', () => {
    expect(add(2, 3)).toBe(5);
  });

  it('should add negative numbers', () => {
    expect(add(-2, -3)).toBe(-5);
  });

  it('should handle zero', () => {
    expect(add(0, 5)).toBe(5);
  });
});

describe('subtract', () => {
  it('should subtract two positive numbers', () => {
    expect(subtract(5, 3)).toBe(2);
  });

  it('should handle negative results', () => {
    expect(subtract(3, 5)).toBe(-2);
  });
});
```

## 🛠️ Data Models

### Project
- `id`: Unique identifier
- `name`: Project name
- `repoUrl`: Git repository URL
- `language`: Programming language (ts, js, python, go, etc.)
- `createdAt`: Creation timestamp

### SourceSnapshot
- `id`: Unique identifier
- `projectId`: Reference to project
- `refName`: Branch or tag name
- `collectedAt`: Analysis timestamp
- `metaJson`: JSON string containing analysis results (modules, functions, classes)

### TestGenerationJob
- `id`: Unique identifier
- `projectId`: Reference to project
- `snapshotId`: Reference to snapshot
- `type`: Test type (unit, integration, contract)
- `status`: Job status (pending, running, completed, failed)
- `createdAt`: Job creation timestamp
- `finishedAt`: Job completion timestamp
- `resultPath`: Path to generated tests
- `errorMsg`: Error message if failed

## 🧪 Test Generation Details

### Unit Tests
- Tests individual functions and methods in isolation
- Covers happy path, edge cases, and error scenarios
- Uses Jest syntax by default
- Includes proper mocking and setup/teardown

### Integration Tests
- Tests multiple components working together
- Validates data flow and interactions
- Includes database and API interactions

### Contract Tests
- Tests HTTP API endpoints
- Validates request/response schemas
- Checks status codes and data types
- Uses supertest for HTTP testing

## 🔧 Configuration

### Environment Variables

- `DATABASE_URL`: PostgreSQL connection string
- `OPENAI_API_KEY`: Your OpenAI API key
- `PORT`: Server port (default: 3001)

### Supported Languages

Currently supported:
- TypeScript ✅
- JavaScript ✅

Coming soon:
- Python
- Go
- Java

## 📁 Project Structure

```
ai-test-suite-generator/
├── src/
│   ├── analyzer/           # Code analysis logic
│   │   ├── types.ts
│   │   ├── typescript-analyzer.ts
│   │   └── index.ts
│   ├── generator/          # Test generation logic
│   │   ├── test-generator.ts
│   │   └── index.ts
│   ├── services/           # Business logic
│   │   └── project-service.ts
│   ├── db/                 # Database client
│   │   └── client.ts
│   ├── cli.ts              # CLI implementation
│   └── server.ts           # Fastify server
├── prisma/
│   └── schema.prisma       # Database schema
├── web/
│   └── index.html          # Web UI
├── generated-tests/        # Output directory
├── temp-repos/             # Cloned repositories
├── docker-compose.yml      # PostgreSQL setup
├── tsconfig.json
├── package.json
└── README.md
```

## 🤝 Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

## 📄 License

MIT

## 🙏 Acknowledgments

- Built with [Fastify](https://www.fastify.io/)
- Powered by [OpenAI](https://openai.com/)
- Database management by [Prisma](https://www.prisma.io/)
- Code analysis with [ts-morph](https://ts-morph.com/)

## 🐛 Troubleshooting

### Database Connection Errors

Make sure PostgreSQL is running:
```bash
docker-compose ps
```

Restart if needed:
```bash
docker-compose restart
```

### OpenAI API Errors

- Check that your API key is valid
- Ensure you have sufficient credits
- Verify the key is set in `.env`

### Analysis Errors

- Ensure the repository URL is correct and accessible
- Check that the repository contains TypeScript/JavaScript files
- Verify file permissions in `temp-repos/`

### Test Generation Failures

- Check the job status with `npm run cli jobs`
- Look for error messages in the output
- Ensure the snapshot contains valid analysis data

## 📚 Additional Resources

- [OpenAI API Documentation](https://platform.openai.com/docs)
- [Prisma Documentation](https://www.prisma.io/docs)
- [ts-morph Documentation](https://ts-morph.com/)
- [Jest Documentation](https://jestjs.io/)
