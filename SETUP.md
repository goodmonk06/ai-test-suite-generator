# Setup Guide

## Prerequisites

Before you begin, ensure you have:
- Node.js 18 or higher installed
- Docker and Docker Compose installed (for PostgreSQL)
- An OpenAI API key

## Step-by-Step Setup

### 1. Clone the Repository

```bash
git clone <repository-url>
cd ai-test-suite-generator
```

### 2. Install Dependencies

```bash
npm install
```

### 3. Set Up Environment Variables

Copy the example environment file:

```bash
cp .env.example .env
```

Edit `.env` and add your OpenAI API key:

```env
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/testsuite?schema=public"
OPENAI_API_KEY="your-actual-openai-api-key-here"
PORT=3001
```

### 4. Start PostgreSQL

Using Docker Compose:

```bash
docker-compose up -d
```

Verify it's running:

```bash
docker-compose ps
```

You should see the `testsuite-postgres` container running.

### 5. Generate Prisma Client

```bash
npm run db:generate
```

### 6. Run Database Migrations

```bash
npm run db:migrate
```

When prompted for a migration name, you can use: `init`

### 7. Build the Project

```bash
npm run build
```

## Running the Application

### CLI Usage

The CLI is now ready to use:

```bash
# List all commands
npm run cli -- --help

# Create a project
npm run cli init -- -n "My Project" -r "https://github.com/user/repo" -l typescript

# List projects
npm run cli list

# Analyze a project (replace <project-id> with actual ID)
npm run cli analyze <project-id>

# Generate tests
npm run cli generate <project-id> --type unit

# View jobs
npm run cli jobs
```

### Web Server

Start the Fastify backend:

```bash
npm run dev
```

The server will be available at `http://localhost:3001`

### Web UI

Open the web UI in your browser:

```bash
# Option 1: Open directly (if your browser supports file:// protocol with React)
open web/index.html

# Option 2: Serve with a static server
npx serve web
```

Then navigate to `http://localhost:3000` (or the port shown by serve)

## Testing the Setup

### Using the Example Library

We've included a sample TypeScript library in `example-lib/` for testing. Here's how to use it:

1. **Initialize Git repo for the example** (if not already done):
   ```bash
   cd example-lib
   git init
   git add .
   git commit -m "Initial commit"
   cd ..
   ```

2. **Create a project pointing to the local example**:
   ```bash
   npm run cli init -- -n "Example Library" -r "file:///home/user/ai-test-suite-generator/example-lib" -l typescript
   ```

   Note the project ID from the output.

3. **Analyze the example library**:
   ```bash
   npm run cli analyze <project-id>
   ```

4. **Generate unit tests**:
   ```bash
   npm run cli generate <project-id> --type unit
   ```

5. **View the generated tests**:
   ```bash
   ls -la generated-tests/<project-id>/unit/src/
   cat generated-tests/<project-id>/unit/src/calculator.test.ts
   ```

## Troubleshooting

### Database Connection Issues

If you encounter database connection errors:

```bash
# Check if PostgreSQL is running
docker-compose ps

# View PostgreSQL logs
docker-compose logs postgres

# Restart PostgreSQL
docker-compose restart postgres
```

### Prisma Client Not Found

If you see "Cannot find module '../generated/prisma/index.js'":

```bash
npm run db:generate
```

### Build Errors

If TypeScript compilation fails:

```bash
# Clean and rebuild
rm -rf dist/
npm run build
```

### OpenAI API Errors

Common issues:
- Invalid API key: Check `.env` file
- Rate limits: Wait a moment and try again
- Insufficient credits: Check your OpenAI account balance

## Development Tips

### Database Management

```bash
# View database in Prisma Studio
npm run db:studio

# Create a new migration after schema changes
npm run db:migrate

# Reset database (WARNING: deletes all data)
npx prisma migrate reset
```

### Cleaning Up

```bash
# Remove generated tests
rm -rf generated-tests/

# Remove cloned repositories
rm -rf temp-repos/

# Stop and remove PostgreSQL container
docker-compose down -v
```

### Updating Dependencies

```bash
npm update
npm audit fix
```

## Project Structure Overview

```
ai-test-suite-generator/
├── src/
│   ├── analyzer/           # Code analysis (ts-morph)
│   ├── generator/          # AI test generation (OpenAI)
│   ├── services/           # Business logic
│   ├── db/                 # Database client
│   ├── cli.ts              # CLI implementation
│   └── server.ts           # Fastify API server
├── prisma/
│   ├── schema.prisma       # Database schema
│   └── migrations/         # Database migrations
├── web/
│   └── index.html          # Web UI
├── example-lib/            # Sample library for testing
├── docker-compose.yml      # PostgreSQL setup
└── README.md               # Main documentation
```

## Next Steps

- Read the main [README.md](README.md) for detailed usage examples
- Explore the API endpoints at `http://localhost:3001/health`
- Try analyzing your own repositories
- Generate tests for real projects

## Getting Help

If you encounter issues:
1. Check this setup guide
2. Review the [README.md](README.md)
3. Check the troubleshooting section
4. Look at the example in `example-lib/`
5. Review error messages carefully - they often indicate the exact issue

## Environment Variables Reference

| Variable | Description | Required | Default |
|----------|-------------|----------|---------|
| `DATABASE_URL` | PostgreSQL connection string | Yes | - |
| `OPENAI_API_KEY` | OpenAI API key for test generation | Yes | - |
| `PORT` | Server port for Fastify API | No | 3001 |
