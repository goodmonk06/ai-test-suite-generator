# 🤖 AI Test Suite Generator

> An intelligent tool that analyzes your codebase and automatically generates comprehensive test suites using OpenAI's GPT models.

[![TypeScript](https://img.shields.io/badge/TypeScript-5.9-blue)](https://www.typescriptlang.org/)
[![Node.js](https://img.shields.io/badge/Node.js-20-green)](https://nodejs.org/)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)

## Overview

AI Test Suite Generator is a production-ready tool that combines static code analysis with AI-powered test generation to automatically create unit tests, integration tests, and contract tests for your TypeScript/JavaScript projects. It uses ts-morph for code analysis and OpenAI's GPT models to generate comprehensive, meaningful test cases.

### Key Features

- **🔍 Smart Code Analysis**: Extracts functions, classes, methods, and their signatures using the TypeScript Compiler API
- **🤖 AI-Powered Generation**: Creates comprehensive test cases using GPT-4o-mini
- **📊 Multiple Test Types**: Supports unit, integration, and contract tests
- **💾 Database Persistence**: Tracks projects, snapshots, and generation jobs
- **🖥️ Dual Interface**: CLI for automation and Web UI for visual management
- **🔄 REST API**: Programmatic access for CI/CD integration
- **🐳 Docker Ready**: Full containerization with Docker Compose

## Tech Stack

### Backend
- **Fastify** - Fast web framework with TypeScript support
- **Prisma** - Type-safe ORM for PostgreSQL
- **ts-morph** - TypeScript Compiler API wrapper for code analysis
- **Zod** - Runtime type validation

### AI & Testing
- **OpenAI GPT-4o-mini** - Test case generation
- **Vitest** - Fast unit testing framework

### Infrastructure
- **PostgreSQL** - Relational database
- **Docker & Docker Compose** - Containerization
- **TypeScript** - End-to-end type safety

## Domain Model

```
Project (1) ──→ (N) SourceSnapshot
   │                     │
   │                     │
   └──→ (N) TestGenerationJob ──→ (1) SourceSnapshot
```

### Core Entities

**Project**
- Represents a repository to analyze
- Contains: name, repoUrl, language
- Has many: snapshots, jobs

**SourceSnapshot**
- Captures code analysis at a point in time
- Contains: refName (branch), metaJson (analysis results)
- Belongs to: Project
- Has many: jobs

**TestGenerationJob**
- Represents a test generation task
- Contains: type (unit/integration/contract), status, resultPath
- Belongs to: Project and SourceSnapshot

## Getting Started

### Requirements

- Node.js 20 or higher
- Docker and Docker Compose
- OpenAI API key ([Get one here](https://platform.openai.com/api-keys))

### Quick Setup (Docker)

1. **Clone and configure**
   ```bash
   git clone <repository-url>
   cd ai-test-suite-generator
   cp .env.example .env
   ```

2. **Add your OpenAI API key to `.env`**
   ```env
   OPENAI_API_KEY=sk-your-actual-key-here
   ```

3. **Start everything with Docker Compose**
   ```bash
   docker compose up -d
   ```

4. **Run migrations and seed**
   ```bash
   docker compose exec app npx prisma migrate deploy
   docker compose exec app npm run db:seed
   ```

5. **Access the application**
   - API: http://localhost:3001
   - Health: http://localhost:3001/health

### Local Development Setup

1. **Install dependencies**
   ```bash
   npm install
   ```

2. **Start PostgreSQL**
   ```bash
   docker compose up -d postgres
   ```

3. **Configure environment**
   ```bash
   cp .env.example .env
   # Edit .env and add your OPENAI_API_KEY
   ```

4. **Set up database**
   ```bash
   npm run db:generate    # Generate Prisma client
   npm run db:migrate     # Run migrations
   npm run db:seed        # Seed demo data
   ```

5. **Build and run**
   ```bash
   npm run build          # Build TypeScript
   npm run dev            # Start dev server
   ```

6. **Run tests**
   ```bash
   npm test               # Run all tests
   npm run test:watch     # Watch mode
   npm run test:coverage  # With coverage
   ```

### Available Scripts

```bash
# Development
npm run dev              # Start dev server with hot reload
npm run build            # Build for production
npm start                # Start production server

# Testing
npm test                 # Run tests once
npm run test:watch       # Run tests in watch mode
npm run test:ui          # Open Vitest UI
npm run test:coverage    # Run with coverage report

# Code Quality
npm run lint             # Check code formatting
npm run lint:fix         # Fix code formatting

# Database
npm run db:generate      # Generate Prisma client
npm run db:migrate       # Run migrations
npm run db:push          # Push schema changes
npm run db:seed          # Seed demo data
npm run db:studio        # Open Prisma Studio

# CLI
npm run cli -- <command> # Run CLI commands
```

## Example Flow: End-to-End Test Generation

This walkthrough demonstrates the complete vertical slice from project creation to test generation.

### 1. Create a Project

**Using CLI:**
```bash
npm run cli init -- \
  --name "Example Library" \
  --repo "https://github.com/example/ts-lib" \
  --language typescript
```

**Using API:**
```bash
curl -X POST http://localhost:3001/api/projects \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Example Library",
    "repoUrl": "https://github.com/example/ts-lib",
    "language": "typescript"
  }'
```

**Response:**
```json
{
  "success": true,
  "data": {
    "id": "clxxx123456789",
    "name": "Example Library",
    "repoUrl": "https://github.com/example/ts-lib",
    "language": "typescript",
    "createdAt": "2025-01-15T10:00:00.000Z"
  }
}
```

### 2. Analyze the Code

**Using CLI:**
```bash
npm run cli analyze clxxx123456789 --branch main
```

**Using API:**
```bash
curl -X POST http://localhost:3001/api/projects/clxxx123456789/analyze \
  -H "Content-Type: application/json" \
  -d '{"branch": "main"}'
```

This will:
1. Clone the repository to `temp-repos/`
2. Analyze all TypeScript files using ts-morph
3. Extract exported functions and classes
4. Create a snapshot with the analysis results

### 3. Generate Tests

**Using CLI:**
```bash
npm run cli generate clxxx123456789 --type unit
```

**Using API:**
```bash
curl -X POST http://localhost:3001/api/jobs \
  -H "Content-Type: application/json" \
  -d '{
    "projectId": "clxxx123456789",
    "type": "unit"
  }'
```

**Job Response:**
```json
{
  "success": true,
  "data": {
    "id": "clyyy987654321",
    "projectId": "clxxx123456789",
    "snapshotId": "clzzz555555555",
    "type": "unit",
    "status": "pending",
    "createdAt": "2025-01-15T10:05:00.000Z"
  }
}
```

### 4. Monitor Progress

**Using CLI:**
```bash
npm run cli jobs
```

**Using API:**
```bash
curl http://localhost:3001/api/jobs/clyyy987654321
```

### 5. Access Generated Tests

Once the job completes, find your tests in:
```
generated-tests/
  └── clxxx123456789/
      └── unit/
          └── src/
              ├── calculator.test.ts
              ├── string-utils.test.ts
              └── user-manager.test.ts
```

### Example Generated Test

```typescript
// generated-tests/clxxx123456789/unit/src/calculator.test.ts
import { describe, it, expect } from 'vitest';
import { add, subtract, divide } from '../../../temp-repos/clxxx123456789/src/calculator';

describe('add', () => {
  it('should add two positive numbers', () => {
    expect(add(2, 3)).toBe(5);
  });

  it('should handle negative numbers', () => {
    expect(add(-2, 3)).toBe(1);
  });

  it('should handle zero', () => {
    expect(add(0, 5)).toBe(5);
  });
});

describe('divide', () => {
  it('should divide two numbers', () => {
    expect(divide(10, 2)).toBe(5);
  });

  it('should throw error when dividing by zero', () => {
    expect(() => divide(10, 0)).toThrow('Cannot divide by zero');
  });
});
```

## Web UI

Open `web/index.html` in your browser or serve it:

```bash
npx serve web
# Navigate to http://localhost:3000
```

Features:
- 📋 Create and manage projects
- 🔍 Trigger code analysis
- ⚡ Generate tests (unit/integration/contract)
- 📊 Monitor job status in real-time
- 📁 View output paths

## API Reference

### Projects

```bash
GET    /api/projects          # List all projects
GET    /api/projects/:id      # Get project details
POST   /api/projects          # Create project
PATCH  /api/projects/:id      # Update project
DELETE /api/projects/:id      # Delete project
```

### Analysis

```bash
POST   /api/projects/:id/analyze  # Analyze project code
```

### Jobs

```bash
GET    /api/jobs              # List all jobs
GET    /api/jobs/:id          # Get job details
POST   /api/jobs              # Create test generation job
```

### Response Format

All API responses follow this structure:

**Success:**
```json
{
  "success": true,
  "data": { ... }
}
```

**Error:**
```json
{
  "success": false,
  "error": {
    "code": "ERROR_CODE",
    "message": "Human readable message",
    "details": [ ... ]  // For validation errors
  }
}
```

## Demo Data

After running `npm run db:seed`, you'll have:
- 3 demo projects
- 2 code snapshots
- 4 test generation jobs (various statuses)

Use this to explore the UI and API without setting up real projects.

## Project Structure

```
ai-test-suite-generator/
├── src/
│   ├── analyzer/              # Code analysis (ts-morph)
│   │   ├── typescript-analyzer.ts
│   │   ├── types.ts
│   │   └── __tests__/
│   ├── generator/             # AI test generation (OpenAI)
│   │   └── test-generator.ts
│   ├── services/              # Business logic
│   │   └── project-service.ts
│   ├── validation/            # Zod schemas
│   │   ├── schemas.ts
│   │   └── __tests__/
│   ├── utils/                 # Error handling, helpers
│   │   ├── errors.ts
│   │   └── __tests__/
│   ├── db/                    # Database client
│   │   └── client.ts
│   ├── cli.ts                 # CLI implementation
│   └── server.ts              # Fastify API server
├── prisma/
│   ├── schema.prisma          # Database schema
│   ├── migrations/            # Migration files
│   └── seed.ts                # Demo data seeding
├── web/
│   └── index.html             # Simple React UI
├── example-lib/               # Sample library for testing
├── Dockerfile                 # Production container
├── docker-compose.yml         # Full stack setup
└── vitest.config.ts           # Test configuration
```

## Testing

### Run the Test Suite

```bash
npm test                    # Run all tests
npm run test:coverage       # With coverage report
```

### Test Coverage

- **Validation schemas**: Input validation and error cases
- **Error handling**: All error types and HTTP responses
- **Code analysis**: TypeScript parsing and extraction
- **Business logic**: Coming soon (add more as needed)

### Writing Tests

```typescript
import { describe, it, expect } from 'vitest';

describe('MyModule', () => {
  it('should do something meaningful', () => {
    // Arrange
    const input = { ... };

    // Act
    const result = myFunction(input);

    // Assert
    expect(result).toEqual(expectedOutput);
  });
});
```

## Future Extensions

### Short Term
- [ ] Support for Python and Go code analysis
- [ ] GitHub integration (analyze via GitHub API)
- [ ] Test quality scoring and improvement suggestions
- [ ] Batch job processing with queue system
- [ ] Export tests to ZIP file

### Medium Term
- [ ] Custom test templates and styles
- [ ] Integration with popular testing frameworks (Mocha, AVA, etc.)
- [ ] Code coverage analysis integration
- [ ] CI/CD pipeline templates
- [ ] Team collaboration features

### Long Term
- [ ] VSCode extension for inline test generation
- [ ] Machine learning model for test quality improvement
- [ ] Multi-language support (Python, Go, Java, C#)
- [ ] Enterprise features (SSO, audit logs, quotas)
- [ ] Self-hosted LLM support (Llama, Mistral)

## Configuration

### Environment Variables

| Variable | Description | Required | Default |
|----------|-------------|----------|---------|
| `DATABASE_URL` | PostgreSQL connection string | Yes | - |
| `OPENAI_API_KEY` | OpenAI API key | Yes | - |
| `PORT` | Server port | No | 3001 |
| `NODE_ENV` | Environment (development/production) | No | development |

### Supported Languages

- ✅ TypeScript
- ✅ JavaScript
- 🔜 Python
- 🔜 Go
- 🔜 Java

## Troubleshooting

### Database Connection Failed

```bash
# Check if PostgreSQL is running
docker compose ps

# View logs
docker compose logs postgres

# Restart
docker compose restart postgres
```

### OpenAI API Errors

- **Invalid API key**: Check `.env` file
- **Rate limits**: Implement backoff or upgrade plan
- **Context too large**: Reduce code snippet size

### Build Errors

```bash
# Clean and rebuild
rm -rf dist node_modules
npm install
npm run build
```

### Tests Failing

```bash
# Ensure example-lib exists
ls -la example-lib/src/

# Regenerate Prisma client
npm run db:generate

# Run with verbose output
npm test -- --reporter=verbose
```

## Contributing

Contributions are welcome! Please:

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Write tests for your changes
4. Ensure all tests pass (`npm test`)
5. Format code (`npm run lint:fix`)
6. Commit your changes (`git commit -m 'Add amazing feature'`)
7. Push to the branch (`git push origin feature/amazing-feature`)
8. Open a Pull Request

## License

MIT License - see [LICENSE](LICENSE) file for details

## Acknowledgments

- Built with [Fastify](https://www.fastify.io/)
- Powered by [OpenAI](https://openai.com/)
- Database by [Prisma](https://www.prisma.io/)
- Analysis with [ts-morph](https://ts-morph.com/)
- Testing with [Vitest](https://vitest.dev/)

---

**Built with ❤️ by the community**

For questions or support, please open an issue on GitHub.
