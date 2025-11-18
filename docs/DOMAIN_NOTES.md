# Domain Notes

## Business Domain

The AI Test Suite Generator operates in the **Developer Tools & DevOps** domain, specifically focusing on **automated test generation** for software projects. This document explains the domain model, business rules, and design decisions.

## Core Concepts

### 1. Multi-Tenancy Model

**Business Need**: Support multiple organizations with isolated data

**Domain Model**:
```
Team (Organization)
  ├─ Plan (free, pro, enterprise)
  ├─ Settings (notifications, auto-analyze)
  ├─ Users (team members)
  ├─ Projects (repositories)
  └─ ApiKeys (programmatic access)
```

**Business Rules**:
- Each Team has exactly one subscription plan
- Teams are isolated - cannot see each other's data
- Users belong to exactly one Team
- API Keys are scoped to a Team for security

**Design Decisions**:
- Single-tenant database with team_id filtering
- Future: Could move to multi-database for large enterprises
- Plan limits enforced at service layer

### 2. Project Lifecycle

**Stages**:
1. **Created**: Project registered, no analysis yet
2. **Analyzing**: Repository being cloned and analyzed
3. **Ready**: At least one snapshot available
4. **Archived**: No longer active, kept for history
5. **Paused**: Temporarily disabled

**Business Rules**:
- Project must have valid Git URL
- Only TypeScript/JavaScript/Python supported (extensible)
- Projects can have multiple snapshots (branches, commits)
- Deletion is soft delete (audit trail)

**Domain Events**:
- `project.created` → Send welcome email, initialize defaults
- `project.analyzed` → Update metrics, notify team
- `project.deleted` → Clean up resources, audit log

### 3. Source Snapshots

**Purpose**: Capture point-in-time codebase state

**Key Attributes**:
- `refName`: Branch or tag name
- `commitHash`: Git commit SHA (optional)
- `metaJson`: Full analysis results (functions, classes, types)
- `summary`: Quick stats (module count, function count)

**Business Rules**:
- Multiple snapshots per project (different branches)
- Snapshots are immutable once created
- Old snapshots can be archived to save space

**Use Cases**:
- Compare test coverage across branches
- Regenerate tests from historical code state
- Track codebase growth over time

### 4. Test Generation Jobs

**Job Types**:
- **Unit Tests**: Individual function/method testing
- **Integration Tests**: Component interaction testing
- **Contract Tests**: API/interface contract validation

**Job Lifecycle**:
```
pending → running → completed
                  → failed → retrying → completed/failed
```

**Business Rules**:
- Jobs can be retried up to `maxRetries` times
- Failed jobs store error message for debugging
- Completed jobs reference result storage path
- High priority jobs processed first

**Design Decisions**:
- Background job processing (non-blocking API)
- Priority queue for job scheduling
- Template selection: user-specified or auto-detect
- Metadata stores additional context (AI model version, etc.)

### 5. Test Templates

**Purpose**: Reusable test code patterns

**Template Variables**:
```typescript
{
  name: 'functionName',
  description: 'Name of the function to test',
  defaultValue: 'myFunction'
}
```

**Example Template**:
```typescript
describe('{{functionName}}', () => {
  it('should {{expectedBehavior}}', () => {
    const result = {{functionName}}({{testInput}});
    expect(result).toBe({{expectedOutput}});
  });
});
```

**Business Rules**:
- Public templates shared across teams
- Private templates scoped to team
- Inactive templates not used in generation
- Templates versioned for reproducibility

**Use Cases**:
- Standardize test style across organization
- Support multiple frameworks (Jest, Vitest, Mocha)
- Language-specific templates (TypeScript vs JavaScript)

### 6. Analysis Rules

**Rule Types**:

**Complexity Rules**:
```json
{
  "ruleType": "complexity",
  "config": {
    "minComplexity": 5
  }
}
```
Only generate tests for functions with cyclomatic complexity ≥ 5

**Pattern Rules**:
```json
{
  "ruleType": "pattern",
  "config": {
    "include": ["^calculate", "^process"],
    "exclude": ["^_", "^internal"]
  }
}
```
Include/exclude functions by name pattern

**Exclusion Rules**:
```json
{
  "ruleType": "exclusion",
  "config": {
    "excludePaths": ["**/*.test.ts", "**/mocks/**"],
    "excludePrivate": true
  }
}
```
Skip specific files or private methods

**Inclusion Rules**:
```json
{
  "ruleType": "inclusion",
  "config": {
    "includePaths": ["src/core/**", "src/utils/**"]
  }
}
```
Only analyze specific paths

**Priority System**:
- Rules applied in priority order (1-1000)
- Higher number = higher priority
- Allows fine-grained control

**Scope**:
- Global rules apply to all projects
- Project-specific rules override global
- Inactive rules skipped

### 7. Project Tags

**Purpose**: Organizational metadata

**Use Cases**:
- Group projects by environment (production, staging)
- Mark priority (critical, high, medium, low)
- Categorize by domain (backend, frontend, data)
- Track features (has-auth, uses-graphql)

**Business Rules**:
- Tags have colors for visual distinction
- Multiple tags per project
- Case-insensitive matching
- Max 50 characters

**Examples**:
```
Tag: "production"     Color: #EF4444 (Red)
Tag: "critical"       Color: #F59E0B (Orange)
Tag: "backend"        Color: #10B981 (Green)
Tag: "typescript"     Color: #3B82F6 (Blue)
```

### 8. Audit Logs

**Purpose**: Compliance and debugging

**Tracked Events**:
- Project created, updated, deleted
- Template created, modified
- Rule created, enabled/disabled
- Job started, completed, failed
- Settings changed

**Log Attributes**:
- `entityType`: What was changed (project, template, rule)
- `entityId`: ID of affected entity
- `action`: What happened (create, update, delete)
- `userId`: Who made the change
- `changes`: Before/after values (JSON)
- `metadata`: Additional context

**Business Rules**:
- Logs are immutable (append-only)
- Retention policy: 90 days default
- Sensitive data excluded from logs
- Indexed for fast querying

**Use Cases**:
- Investigate unexpected behavior
- Compliance audits (SOC 2, GDPR)
- User activity tracking
- Rollback decision support

## Design Patterns

### 1. Service Layer Pattern

**Why**: Separate business logic from infrastructure concerns

**Structure**:
```
API Layer (server.ts)
  ↓ validates input, formats output
Service Layer (services/)
  ↓ enforces business rules, orchestrates
Repository Layer (Prisma)
  ↓ data access
Database (PostgreSQL)
```

**Benefits**:
- Testable business logic
- Reusable across endpoints
- Clear separation of concerns

### 2. Adapter/Plugin Pattern

**Why**: Support multiple implementations without changing core logic

**Examples**:
- Language analyzers (TypeScript, Python, Go)
- Test generators (AI, template, rule-based)
- Storage backends (filesystem, S3, GitHub)

**Benefits**:
- Extensibility
- Easier testing with mocks
- Third-party integrations

### 3. Event-Driven Architecture

**Why**: Decouple components and enable async workflows

**Flow**:
```
Service emits event
  ↓
Event bus
  ↓
Multiple subscribers react
```

**Benefits**:
- Loose coupling
- Easy to add new features
- Audit trail built-in

### 4. Repository Pattern

**Why**: Abstract data access, make testing easier

**Implementation**: Prisma ORM provides this pattern

**Benefits**:
- Database-agnostic business logic
- Easy to mock in tests
- Type-safe queries

## Bounded Contexts

### Core Domain

**Test Generation**:
- Project analysis
- Test code generation
- Template management

**Supporting Domains**:

**User Management**:
- Authentication
- Authorization
- Team administration

**Infrastructure**:
- Logging
- Metrics
- Storage
- Queue management

**Integration**:
- Git operations
- AI API calls
- Webhook dispatching

## Ubiquitous Language

**Domain Terms**:

- **Project**: A source code repository to be tested
- **Snapshot**: A point-in-time analysis of a codebase
- **Job**: An asynchronous test generation task
- **Template**: A reusable test code pattern
- **Rule**: A configurable constraint on analysis/generation
- **Analyzer**: A component that parses source code
- **Generator**: A component that creates test code
- **Module**: A source code file (e.g., TypeScript file)
- **Function Signature**: Extracted function metadata (name, params, return type)
- **Class Info**: Extracted class metadata (name, methods, properties)

## Business Rules Summary

### Project Rules
1. Repository URL must be valid Git URL
2. Language must be supported (TypeScript, JavaScript, Python, Go)
3. Projects can be archived but not hard-deleted
4. Each project belongs to exactly one team

### Snapshot Rules
1. Created from valid Git reference (branch, tag, commit)
2. Immutable after creation
3. Must contain analysis results (metaJson)
4. Linked to parent project

### Job Rules
1. Must reference existing project and snapshot
2. Can only be in one status at a time
3. Retries limited by maxRetries setting
4. Results stored persistently

### Template Rules
1. Must specify framework and language
2. Variables must be valid identifiers
3. Public templates accessible to all teams
4. Private templates scoped to creating team

### Rule Rules
1. Priority must be 1-1000
2. Config must be valid JSON
3. Project-specific rules override global
4. Inactive rules not applied

### Tag Rules
1. Color must be valid hex (#RRGGBB)
2. Name max 50 characters
3. Unique per project (no duplicate tags)

## Future Domain Extensions

### Planned Features
1. **Coverage Tracking**: Link generated tests to execution coverage
2. **Test Mutations**: AI-powered test improvements
3. **Multi-Language Projects**: Analyze polyglot repositories
4. **Visual Test Builder**: UI for template creation
5. **Test Suites**: Group related tests together
6. **Custom Assertions**: Template assertion libraries
7. **Performance Tests**: Generate load/performance tests
8. **Regression Detection**: Identify untested changed code

### Integration Opportunities
1. **CI/CD Platforms**: GitHub Actions, GitLab CI, Jenkins
2. **Issue Trackers**: Jira, Linear, GitHub Issues
3. **Code Review**: Pull request comments with test suggestions
4. **IDEs**: VSCode/IntelliJ plugins
5. **Chat Platforms**: Slack, Discord, Teams notifications

## Lessons Learned

### What Worked
- ✅ Prisma for type-safe database access
- ✅ Zod for runtime validation
- ✅ Event-driven architecture for extensibility
- ✅ Background job processing for performance
- ✅ Plugin system for language support

### What Could Be Improved
- ⚠️ Need actual queue system (BullMQ, SQS) for production
- ⚠️ Rate limiting not yet implemented
- ⚠️ Authentication is basic, need OAuth
- ⚠️ No real-time job status updates (WebSocket)
- ⚠️ Template versioning could be more robust

### Design Tradeoffs
1. **Monolith vs Microservices**: Started with monolith for simplicity, can split later
2. **Sync vs Async**: Chose async for test generation to avoid blocking
3. **SQL vs NoSQL**: Chose SQL for relational integrity and complex queries
4. **AI vs Template**: Support both, let users choose
5. **Storage**: Filesystem default, but pluggable for cloud

## Conclusion

This domain model balances **simplicity** (easy to understand and extend) with **power** (handles complex scenarios). The event-driven architecture and plugin system provide excellent extensibility without sacrificing maintainability.

The multi-tenant design with teams, users, and API keys positions the system for SaaS deployment while still supporting self-hosted scenarios.

The comprehensive audit logging and domain events make the system observable and debuggable, critical for production use.
