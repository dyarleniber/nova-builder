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
- Authentication: Better Auth hosted in-process — see "Authentication" below for the rules
- Object storage, email, AI text + image generation: each integration lives behind an adapter in `infrastructure/` — see "External Integrations" below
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
- **`routes/`** — Thin HTTP handlers. No business logic. They call use cases. See "Routes" section below.
- **`infrastructure/`** — Anything that wraps an external system: message bus producers, third-party API clients, cache wrappers.
- **`utils/`** — Pure functions only. No I/O, no DI, no side effects. If it needs dependencies, it's a use case.

## Routes

- **One route per file.** Each file in `src/routes/` defines exactly one HTTP endpoint.
- **File name = handler name = `{verb}{UrlSegment}`** in camelCase (e.g. `getMe.ts` exports `getMeFactory`; `patchUserEmail.ts` exports `patchUserEmailFactory`). The verb is the HTTP method (`get`, `post`, `patch`, `delete`); the URL segment is the final, meaningful path segment of the route.
- Each file exports a single `xxxFactory: (deps) => RequestHandler`. **Never** create an `express.Router()` inside a route file.
- Mounting (`app.get`/`app.patch`/...) and middleware composition (`requireAuth`, `requireWorkspace`, ...) happen exclusively in `src/server.ts`.
- Route handlers receive **concrete, already-composed** dependencies. They never call other factories themselves.

## Composition Root

`src/entryPoint.ts` is the **only** place where `xxxFactory(...)` is called. Every collection, lib, middleware, and route handler is composed there, then passed into `createServer(...)` and `initAuth(...)`. Neither `server.ts`, `auth.ts`, nor any route or lib file may compose factories — they only receive the resulting functions.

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

## Authentication

Better Auth runs **in-process** in this service and owns the entire auth surface at `/api/auth/*`. Durable rules:

- Do not hand-roll sign-in, sign-out, sign-up, password-reset, magic-link, or token endpoints. Better Auth mounts them. If you need a new auth behavior, configure it in `src/auth.ts` (plugins, hooks, additional fields) — don't add a parallel `routes/auth*.ts`.
- Protected business routes mount the shared `requireAuth` middleware, which verifies a Bearer JWT against the local JWKS endpoint Better Auth exposes. Routes never re-verify or re-decode the JWT themselves; they read `req.userId` and move on.
- Workspace resolution is a separate middleware (`requireWorkspace`) that runs after `requireAuth` on routes scoped to a workspace.
- User-lifecycle side effects (default workspace, onboarding-state, welcome email) live in **idempotent** lib functions invoked from Better Auth's `databaseHooks.user.create.after`. Idempotent so the same function can also be called as a safety net from `/me`.
- No password storage, no social-provider OAuth, no external auth webhooks. `emailAndPassword: { enabled: false }`.

## External Integrations

Every external system (object storage, email, AI text generation, AI image generation, future things like analytics or payments) follows the same pattern:

- The SDK is wrapped in a single adapter under `infrastructure/<system>/` exposing a small, provider-neutral interface.
- `lib/`, `routes/`, and workers may **only** import the interface — never the underlying SDK. This is what keeps us able to swap providers later.
- Tests mock the interface, not the SDK.
- Provider-specific quirks (auth flavors, safety settings, retry semantics) live entirely inside the adapter.

Adapters currently in use:

- Object storage — exposes a provider-neutral interface and uses pre-signed URLs for uploads/downloads.
- Email — a single `Emailer` interface; all transactional email (including magic links) goes through it.
- AI text + image — `TextGenerator` and `ImageGenerator` interfaces, with the concrete provider selected by factory.

Two rules that apply across all integrations:

1. **Never proxy heavy payloads through the API** when a pre-signed URL works (uploads especially).
2. **The frontend never sees provider names.** No "powered by X" strings; no provider-specific request shapes crossing the API boundary.

## Configuration and Credentials

Every piece of configuration comes from environment variables loaded in `src/config.ts`:

- `config.ts` reads `process.env`, validates with Zod, and exposes a frozen `Config`. Missing or invalid values fail startup loudly — no silent defaults for secrets.
- The complete, canonical list of required variables lives in `apps/api/.env.example` (and only there). When you add an integration, add its variables there, validate them in `config.ts`, and reference them through the `Config` object — never read `process.env` directly outside `config.ts`.
- The actual `.env` file is gitignored. Never commit secrets.

## Background Jobs (Producer Side)

This service is a **producer** for the queue. Workers (consumers) live in `apps/worker`. When you need to defer work:

1. Add a typed producer in `infrastructure/queues/` that wraps the BullMQ `Queue` for the relevant queue name.
2. Inject it into the use case that needs to enqueue work.
3. The use case calls `await queue.add(jobName, payload)` and returns.

Never run long-running work inline in a route handler. If an operation takes longer than ~1 second or calls a flaky external service, it goes to a job.
