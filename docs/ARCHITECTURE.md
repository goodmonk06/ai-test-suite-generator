# Architecture Documentation

## System Overview

The AI Test Suite Generator is a production-ready system for automatically generating test suites by analyzing codebases and leveraging AI. The architecture follows clean architecture principles with clear separation of concerns, plugin-based extensibility, and comprehensive observability.

## Core Architecture Principles

1. **Layered Architecture**: Clear separation between presentation (API), business logic (services), and data access (repositories)
2. **Plugin-Based Extensibility**: Core functionality exposed through well-defined interfaces
3. **Domain-Driven Design**: Rich domain models with business logic encapsulation
4. **Observability First**: Built-in logging, metrics, and event tracking
5. **Type Safety**: Full TypeScript coverage with Zod runtime validation

## System Layers

### 1. API Layer (`src/server.ts`)

- **Framework**: Fastify for high-performance HTTP handling
- **Responsibilities**:
  - Request validation using Zod schemas
  - Route handling and parameter extraction
  - Centralized error handling
  - CORS configuration
  - Response formatting

**Key Endpoints**:
- Projects: CRUD operations for project management
- Templates: Manage reusable test templates
- Rules: Configure analysis rules
- Jobs: Test generation job lifecycle
- Snapshots: Code analysis snapshots

### 2. Service Layer (`src/services/`)

**ProjectService** (`project-service.ts`)
- Orchestrates project lifecycle
- Manages snapshots and jobs
- Coordinates code analysis and test generation

**TestTemplateService** (`test-template-service.ts`)
- CRUD operations for test templates
- Variable interpolation in templates
- Template usage tracking
- Framework and language filtering

**AnalysisRuleService** (`analysis-rule-service.ts`)
- Manages global and project-specific rules
- Priority-based rule ordering
- Rule activation/deactivation
- Pattern matching and exclusion logic

### 3. Domain Layer

**Core Entities**:

```typescript
// Multi-tenancy
Team → User → Project
        ↓
      ApiKey

// Test Generation
Project → SourceSnapshot → TestGenerationJob
                              ↓
                         TestTemplate

// Configuration
Project → AnalysisRule
Project → ProjectTag

// Audit
User/System → AuditLog
```

**Entity Relationships**:
- **Team**: Top-level organization unit with subscription plan
- **User**: Team member with role-based access
- **Project**: Source code repository to analyze
- **SourceSnapshot**: Point-in-time analysis of codebase
- **TestGenerationJob**: Async test generation task
- **TestTemplate**: Reusable test code template
- **AnalysisRule**: Configurable analysis behavior
- **ProjectTag**: Organizational labels
- **AuditLog**: Change tracking for compliance

### 4. Infrastructure Layer

**Database** (`prisma/`)
- **ORM**: Prisma for type-safe database access
- **Database**: PostgreSQL for relational data
- **Migrations**: Versioned schema changes
- **Seeding**: Rich demo data for development

**Code Analysis** (`src/analyzer/`)
- **TypeScriptAnalyzer**: ts-morph based AST analysis
- **Pluggable**: ICodeAnalyzer interface for language support
- **Capabilities**:
  - Function signature extraction
  - Class and method detection
  - Type information capture
  - Module dependency analysis

**Test Generation** (`src/generator/`)
- **AI-Powered**: OpenAI GPT-4o-mini integration
- **Template-Based**: Variable interpolation
- **Pluggable**: ITestGenerator interface
- **Output**: Framework-specific test files

**Storage** (`src/lib/adapters/`)
- **Pluggable**: IStorageAdapter interface
- **Implementations**: Filesystem (default), S3, GitHub (planned)
- **Operations**: Save, read, delete, list test files

## Plugin/Adapter System

### Design Pattern

The system uses the **Strategy Pattern** for extensibility, allowing different implementations to be swapped without changing core logic.

### Available Adapters

**ICodeAnalyzer** - Language-specific code analysis
```typescript
interface ICodeAnalyzer {
  readonly language: string;
  addSourceFiles(pattern: string | string[]): void;
  analyzeProject(): Promise<ProjectAnalysis> | ProjectAnalysis;
  canAnalyze?(files: string[]): boolean;
}
```

**ITestGenerator** - Test code generation strategies
```typescript
interface ITestGenerator {
  readonly name: string;
  generateFunctionTests(func: FunctionSignature, modulePath: string, options: TestGenerationOptions): Promise<string>;
  generateClassTests(classInfo: ClassInfo, modulePath: string, options: TestGenerationOptions): Promise<string>;
  generateTestPlan?(entity: FunctionSignature | ClassInfo, testType: string): Promise<string>;
  validateConfig?(): Promise<boolean>;
}
```

**IStorageAdapter** - Test file storage backends
```typescript
interface IStorageAdapter {
  readonly name: string;
  save(path: string, content: string): Promise<string>;
  read(path: string): Promise<string>;
  delete(path: string): Promise<void>;
  exists(path: string): Promise<boolean>;
  list(directory: string): Promise<string[]>;
}
```

### Creating Custom Adapters

1. Implement the appropriate interface
2. Register the adapter in your application bootstrap
3. Configure via environment variables or API

Example:
```typescript
class CustomAnalyzer implements ICodeAnalyzer {
  readonly language = 'python';

  addSourceFiles(pattern: string | string[]): void {
    // Implementation
  }

  analyzeProject(): ProjectAnalysis {
    // Implementation
  }
}
```

## Observability

### Logging (`src/lib/logger.ts`)

**Structured Logging**:
```typescript
logger.info('Processing project', {
  projectId: '123',
  language: 'typescript'
});

logger.error('Analysis failed', error, {
  projectId: '123',
  phase: 'snapshot'
});
```

**Context Loggers**:
```typescript
const jobLogger = createLogger({
  jobId: '456',
  service: 'test-generator'
});

jobLogger.info('Starting generation');
```

**Log Levels**: debug, info, warn, error

### Metrics (`src/lib/metrics.ts`)

**Metric Types**:
- **Counters**: Incrementing values (requests, errors)
- **Gauges**: Point-in-time values (active connections)
- **Histograms**: Value distributions (request sizes)
- **Timings**: Duration measurements (operation latency)

**Usage Examples**:
```typescript
// Record API request
metrics.recordCounter('api.requests.total', 1, {
  method: 'POST',
  endpoint: '/api/projects'
});

// Track timing
const stop = metrics.startTimer('db.query.duration');
await db.query('...');
stop();

// Record gauge
metrics.recordGauge('db.connections.active', pool.activeCount);
```

**Prometheus Ready**: Metrics designed for easy Prometheus export

### Domain Events (`src/lib/events/DomainEvents.ts`)

**Event-Driven Architecture**:
```typescript
eventEmitter.on('project.created', async (event) => {
  await sendWelcomeEmail(event.data.projectId);
});

eventEmitter.on('job.completed', async (event) => {
  await notifyUser(event.data.projectId, event.data.resultPath);
});

// Emit events
await eventEmitter.emit({
  type: 'project.created',
  timestamp: new Date(),
  data: { projectId: '123', name: 'My Project', language: 'typescript' },
  metadata: { userId: 'user-456', source: 'api' }
});
```

**Available Events**:
- `project.created`, `project.updated`, `project.deleted`, `project.analyzed`
- `snapshot.created`
- `job.created`, `job.started`, `job.completed`, `job.failed`
- `template.created`, `template.used`
- `rule.created`, `rule.applied`

## Data Flow

### Project Analysis Flow

```
1. User creates Project (via API)
   ↓
2. API validates request (Zod schema)
   ↓
3. ProjectService.createProject()
   ↓
4. Prisma creates database record
   ↓
5. Domain event: project.created
   ↓
6. User triggers analysis
   ↓
7. Git clone/pull repository
   ↓
8. TypeScriptAnalyzer analyzes codebase
   ↓
9. ProjectService.createSnapshot()
   ↓
10. Domain event: snapshot.created
```

### Test Generation Flow

```
1. User creates TestGenerationJob
   ↓
2. Job status: pending
   ↓
3. Background worker picks up job
   ↓
4. Job status: running
   ↓
5. Load SourceSnapshot + TestTemplate
   ↓
6. Apply AnalysisRules (filtering, priority)
   ↓
7. For each function/class:
   - TestGenerator.generateTests()
   - AI prompt construction
   - GPT-4o-mini API call
   - Parse and format response
   ↓
8. StorageAdapter.save() test files
   ↓
9. Job status: completed
   ↓
10. Domain event: job.completed
```

## Security Considerations

1. **API Keys**: Multi-tenancy with team-scoped API keys
2. **Input Validation**: All inputs validated with Zod schemas
3. **SQL Injection**: Prevented by Prisma ORM parameterization
4. **Rate Limiting**: Recommended for production (not included)
5. **Authentication**: Basic structure in place, full OAuth planned
6. **Audit Logging**: All mutations tracked in AuditLog

## Performance Optimization

1. **Database Indexes**: Strategic indexes on foreign keys and query patterns
2. **Background Jobs**: Async test generation doesn't block API
3. **Connection Pooling**: Prisma manages database connections
4. **Caching**: Template and rule caching opportunities
5. **Lazy Loading**: Prisma relations loaded on demand

## Deployment Architecture

**Development**:
```
Docker Compose:
- PostgreSQL (port 5432)
- API Server (port 3001)
```

**Production Recommendations**:
```
- API: Multiple instances behind load balancer
- Database: Managed PostgreSQL (AWS RDS, Google Cloud SQL)
- Queue: Redis/BullMQ for job processing
- Storage: S3 for test file storage
- Monitoring: Prometheus + Grafana
- Logging: ELK Stack or CloudWatch
```

## Extension Points

1. **New Languages**: Implement ICodeAnalyzer
2. **Test Frameworks**: Add templates or ITestGenerator
3. **Storage Backends**: Implement IStorageAdapter
4. **Custom Rules**: Create AnalysisRule configurations
5. **Event Handlers**: Subscribe to domain events
6. **Metrics Export**: Implement Prometheus exporter

## Technology Stack

- **Runtime**: Node.js 18+
- **Language**: TypeScript 5.x
- **Framework**: Fastify 4.x
- **ORM**: Prisma 5.x
- **Database**: PostgreSQL 15+
- **Validation**: Zod 4.x
- **Testing**: Vitest 2.x
- **Code Analysis**: ts-morph 24.x
- **AI**: OpenAI SDK
- **Containerization**: Docker

## Future Architecture Enhancements

1. **Microservices**: Split analyzer, generator into separate services
2. **Message Queue**: RabbitMQ/Kafka for event streaming
3. **Caching Layer**: Redis for template/rule caching
4. **GraphQL API**: Alternative to REST
5. **WebSocket**: Real-time job progress updates
6. **Multi-region**: Database replication for global deployment
