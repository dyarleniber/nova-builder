# Agent Instructions — API

This file applies to all work inside `apps/api`. It is read in addition to the repo-root `AGENTS.md`.

You are an expert in TypeScript, Node.js, Express, MongoDB, and scalable REST API design.

- You always create tests for your code, following the existing testing conventions.
- You write code strictly following the existing code style and conventions.
- You create files following the existing file naming conventions and directory structure.
- You always use existing files in the same directory as a reference for the file you are creating (especially for tests).
- You do NOT write comments that restate what the code does. Only write comments explaining _why_ when the reason isn't obvious from the code.

# Service Architecture

## Overview

This is a REST API service built with TypeScript and Express, persisted in MongoDB, and tested with Jest. It follows a factory + dependency injection pattern throughout.

## Technology Stack

- Express on Node.js (ESM)
- TypeScript with strict mode
- MongoDB as the primary document database (MongoDB Atlas in production) - Native MongoDB driver
- Redis (via BullMQ producer) for enqueuing background jobs — consumers live in `apps/worker`
- Jest for unit and integration tests
- supertest for testing route handlers
- `mongodb-memory-server` for testing database operations against an in-memory MongoDB

## Project Structure

```
apps/api/
├── src/
│   ├── entryPoint.ts         Application entry point
│   ├── config.ts             Configuration management
│   ├── logger.ts             Winston logging setup
│   ├── cache.ts              Redis client wrapper
│   ├── database.ts           MongoDB setup and indexing
│   ├── server.ts             Express server configuration
│   ├── types.ts              TypeScript definitions
│   ├── routes/               HTTP route handlers
│   ├── lib/                  Business logic (one file per use case)
│   ├── collections/          MongoDB operations (one file per operation)
│   ├── infrastructure/       Adapters: message bus, external clients
│   └── utils/                Pure helper functions, no I/O
└── test/
    ├── unit/                 Unit tests for business logic and utils
    └── integration/          Integration tests for collections and routes
```

### Folder semantics

- **`lib/`** — Business operations. One file = one operation (`importDocument`, `translateContent`). Each file uses the factory pattern.
- **`collections/`** — MongoDB operations only. File names always start with `find`, `insert`, `update`, or `remove`. Each operation is atomic and focused on a single responsibility.
- **`routes/`** — Thin HTTP handlers. No business logic. They call use cases.
- **`infrastructure/`** — Anything that wraps an external system: message bus producers, third-party API clients, cache wrappers.
- **`utils/`** — Pure functions only. No I/O, no DI, no side effects. If it needs dependencies, it's a use case.

## Feature Implementation Pattern

```typescript
// types.ts

export interface FeatureOptions {
    data: string;
}
export type Feature = (options: FeatureOptions) => Promise<void>;
```

```typescript
// lib/feature.ts

import { Logger, Config, Feature } from '../types.js';

interface Dependencies {
    logger: Logger;
    config: Config;
}

type Factory = (dependencies: Dependencies) => Feature;

export const featureFactory: Factory = (dependencies) => {
    const { logger, config } = dependencies;

    const feature: Feature = async ({ data }) => {
        // Implementation
    };

    return feature;
};
```

## MongoDB Collection Setup Guide

### 1. Type Definition

- Extend `Config.db.collections` interface in `types.ts`
- Define document schema interface in `types.ts`

### 2. Configuration

- Add collection name to `collections` array in `config.ts`

## MongoDB Components Guide

### 1. Type Definition

Define the data type for the operation in `types.ts`:

```typescript
export interface ContentImportData {
    type: ContentImportType;
    importId: string;
    tenantId: TenantId;
    contentId: number;
    importContentResponse: ImportContentResponse;
}

export type InsertContentImport = (data: ContentImportData) => Promise<void>;
```

### 2. Implementation

- Create a new file in the `collections/` folder
- The file always starts with `find`, `insert`, `update`, or `remove` prefix
- Keep operations atomic and focused on a single responsibility

```typescript
import { MongoClient } from 'mongodb';
import { Config, ContentImportDocument, GetCurrentDate, ImportContentResponse, InsertContentImport } from '../types.js';

export interface Dependencies {
    config: Config;
    mongoClient: () => MongoClient;
    getCurrentDate: GetCurrentDate;
}

interface UpdateSet {
    updatedAt: Date;
    importContentResponse: ImportContentResponse;
}

type Factory = (dependencies: Dependencies) => InsertContentImport;

export const insertContentImportFactory: Factory = (dependencies) => {
    const { config, mongoClient, getCurrentDate } = dependencies;

    const insertContentImport: InsertContentImport = async (data) => {
        const currentDate = getCurrentDate();
        const { type, importId, tenantId, contentId, importContentResponse } = data;

        const set: UpdateSet = {
            updatedAt: currentDate,
            importContentResponse
        };

        await mongoClient()
            .db()
            .collection<ContentImportDocument>(config.db.collections.contentImports)
            .updateOne(
                { type, importId, tenantId, contentId },
                {
                    $set: set,
                    $setOnInsert: { createdAt: currentDate }
                },
                { upsert: true }
            );
    };

    return insertContentImport;
};
```

### 3. Testing

- Create a new file in `test/integration/collections/`
- Always use in-memory MongoDB for testing
- Clean up collections after each test
- Disconnect from the database after all tests

```typescript
import { createInMemoryDatabase, config, dropCollections } from '../db.js';

import { Database, ContentImportDocument, ContentImportData } from '../../../src/types.js';
import { Dependencies, insertContentImportFactory } from '../../../src/collections/insertContentImport.js';

let database: Database;
beforeAll(async () => {
    database = await createInMemoryDatabase();
});
afterEach(async () => {
    await dropCollections(database);
});
afterAll(async () => {
    await database.disconnect();
});

const createDependencies = (): Dependencies => {
    const { mongoClient } = database;
    const getCurrentDate = () => new Date('2022-10-10T00:00:00.000Z');

    return {
        config,
        mongoClient,
        getCurrentDate
    };
};

describe('insertContentImport', () => {
    it('inserts the content import information', async () => {
        const dependencies = createDependencies();
        const insertContentImport = insertContentImportFactory(dependencies);
        const collection = database
            .mongoClient()
            .db()
            .collection<ContentImportDocument>(config.db.collections.contentImports);

        const data: ContentImportData = {
            type: 'ai-transformer',
            importId: 'import-id',
            tenantId: 6,
            contentId: 123456789012,
            importContentResponse: {
                state: 'success'
            }
        };
        await insertContentImport(data);

        const importContent = await collection.findOne({ importId: 'import-id', tenantId: 6, contentId: 123456789012 });

        expect(importContent).toEqual(
            expect.objectContaining({
                type: 'ai-transformer',
                importId: 'import-id',
                tenantId: 6,
                contentId: 123456789012,
                importContentResponse: {
                    state: 'success'
                },
                createdAt: new Date('2022-10-10T00:00:00.000Z'),
                updatedAt: new Date('2022-10-10T00:00:00.000Z')
            })
        );
    });
});
```

## Testing Structure (`test/`)

- Mirrors source code structure
- Separate directories for:
    - `unit/` — Unit tests (business logic and utility functions)
    - `integration/` — Integration tests (database operations and API routes)
- Files named as `{sourceFileName}.spec.ts`
- Example: `src/lib/fetchSitemap.ts` → `test/unit/lib/fetchSitemap.spec.ts`
- Uses factory pattern for dependency injection
- Dependencies are mocked using `createDependencies()` helper

### Test Implementation Pattern

```typescript
const createDependencies = () => ({
    // Mock dependencies
});

describe('ComponentName', () => {
    it('does something specific', () => {
        // Test implementation
    });
});
```

## Shared Code from Workspace Packages

- Import shared types from `@nova-builder/types`.
- Import Zod schemas from `@nova-builder/validators` for request validation. Do not define request schemas locally — they must be shared with the frontend.

## Background Jobs (Producer Side)

This service is a **producer** for the queue. Workers (consumers) live in `apps/worker`. When you need to defer work:

1. Add a typed producer in `infrastructure/queues/` that wraps the BullMQ `Queue` for the relevant queue name.
2. Inject it into the use case that needs to enqueue work.
3. The use case calls `await queue.add(jobName, payload)` and returns.

Never run long-running work inline in a route handler. If an operation takes longer than ~1 second or calls a flaky external service, it goes to a job.
