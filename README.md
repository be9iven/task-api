# Task API

A REST API for managing tasks, built with TypeScript, Fastify, Kysely, and SQLite.

## Features

- Full CRUD for tasks
- Status transitions with enforced rules (`todo → in_progress → done`, etc.)
- Filtering by status, priority, tag, and date range
- Keyword search across title and description
- Pagination and sorting
- API key authentication (`X-API-Key` header)
- OpenAPI docs at `/docs`

## Quick Start

```bash
# Install dependencies
npm install

# Configure environment
cp .env.example .env
# Edit .env and set API_KEYS to a secure value:
# node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"

# Create data directory and start dev server
mkdir -p data
npm run dev
```

Server runs at `http://localhost:3000`.

## API

All endpoints (except `/health`) require the `X-API-Key` header.

| Method | Path | Description |
|--------|------|-------------|
| `GET` | `/health` | Health check (no auth) |
| `POST` | `/api/v1/tasks` | Create a task |
| `GET` | `/api/v1/tasks` | List tasks |
| `GET` | `/api/v1/tasks/:id` | Get a task |
| `PATCH` | `/api/v1/tasks/:id` | Update a task |
| `DELETE` | `/api/v1/tasks/:id` | Delete a task |
| `POST` | `/api/v1/tasks/:id/status` | Transition task status |

### Task fields

| Field | Type | Description |
|-------|------|-------------|
| `id` | UUID | Auto-generated |
| `title` | string | Required, 1–255 chars |
| `description` | string\|null | Optional |
| `status` | enum | `todo`, `in_progress`, `done`, `cancelled` |
| `priority` | enum | `low`, `medium`, `high`, `critical` |
| `dueDate` | string\|null | ISO 8601 date (YYYY-MM-DD) |
| `tags` | string[] | Up to 10 tags |
| `createdAt` | string | ISO 8601 timestamp |
| `updatedAt` | string | ISO 8601 timestamp |

### Status transitions

```
todo        → in_progress, cancelled
in_progress → done, cancelled, todo
done        → in_progress
cancelled   → todo
```

### Query parameters for `GET /api/v1/tasks`

| Parameter | Description |
|-----------|-------------|
| `page` | Page number (default: 1) |
| `limit` | Items per page, max 100 (default: 20) |
| `status` | Filter by status |
| `priority` | Filter by priority |
| `tag` | Filter by tag (exact match) |
| `dueDateFrom` | Filter due date ≥ value (YYYY-MM-DD) |
| `dueDateTo` | Filter due date ≤ value (YYYY-MM-DD) |
| `search` | Keyword search in title and description |
| `sortBy` | `createdAt`, `updatedAt`, `dueDate`, `priority` |
| `sortOrder` | `asc` or `desc` (default: `desc`) |

### Example requests

```bash
KEY="your-api-key"

# Create a task
curl -X POST http://localhost:3000/api/v1/tasks \
  -H "Content-Type: application/json" \
  -H "X-API-Key: $KEY" \
  -d '{"title":"Buy groceries","priority":"high","tags":["personal"]}'

# List tasks filtered by priority
curl "http://localhost:3000/api/v1/tasks?priority=high&sortBy=dueDate" \
  -H "X-API-Key: $KEY"

# Transition status
curl -X POST http://localhost:3000/api/v1/tasks/:id/status \
  -H "Content-Type: application/json" \
  -H "X-API-Key: $KEY" \
  -d '{"status":"in_progress"}'
```

## Scripts

```bash
npm run dev          # Start dev server with hot reload
npm run build        # Compile TypeScript
npm start            # Run compiled output
npm test             # Run tests
npm run test:coverage  # Run tests with coverage report
npm run typecheck    # Type check without emitting
```

## Tech Stack

- **Runtime**: Node.js 22
- **Framework**: Fastify 5
- **Query builder**: Kysely
- **Database**: SQLite (better-sqlite3)
- **Validation**: Fastify JSON Schema (Ajv)
- **Testing**: Vitest
- **Language**: TypeScript 5
