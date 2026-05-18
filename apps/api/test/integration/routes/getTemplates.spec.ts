import request from 'supertest';
import express from 'express';
import type { Request } from 'express';
import { createInMemoryDatabase, config, dropCollections } from '../db.js';
import type { Database, TemplateDocument } from '../../../src/types.js';
import { getTemplatesFactory } from '../../../src/routes/getTemplates.js';
import { getTemplateFactory } from '../../../src/routes/getTemplate.js';

let db: Database;

beforeAll(async () => {
    db = await createInMemoryDatabase();
});

afterEach(async () => {
    await dropCollections(db);
});

afterAll(async () => {
    await db.disconnect();
});

const createApp = () => {
    const getTemplates = getTemplatesFactory({ mongoClient: db.mongoClient, config });
    const getTemplate = getTemplateFactory({ mongoClient: db.mongoClient, config });

    const app = express();
    app.use(express.json());
    app.use((req: Request, _res, next) => {
        (req as Request & { workspaceId: string }).workspaceId = 'workspace-1';
        next();
    });
    app.get('/templates', getTemplates);
    app.get('/templates/:templateId', getTemplate);
    return app;
};

const makeTemplate = (overrides: Partial<TemplateDocument> = {}): Omit<TemplateDocument, '_id'> => {
    const now = new Date('2024-01-01T00:00:00.000Z');
    return {
        id: 'tpl-1',
        workspaceId: null,
        name: 'Test Template',
        category: 'announcement',
        description: 'A test template',
        promptStructure: 'Write an announcement post about {topic}.',
        exampleOutput: 'Big news! We are thrilled to announce…',
        isSystem: true,
        createdAt: now,
        updatedAt: now,
        ...overrides
    };
};

describe('GET /templates', () => {
    it('returns empty array when no templates exist', async () => {
        const res = await request(createApp()).get('/templates');
        expect(res.status).toBe(200);
        expect(res.body).toEqual([]);
    });

    it('returns system templates', async () => {
        await db.mongoClient().db().collection(config.db.collections.templates).insertOne(makeTemplate());

        const res = await request(createApp()).get('/templates');

        expect(res.status).toBe(200);
        expect(res.body).toHaveLength(1);
        expect(res.body[0].id).toBe('tpl-1');
    });

    it('returns workspace-specific templates alongside system templates', async () => {
        await db
            .mongoClient()
            .db()
            .collection(config.db.collections.templates)
            .insertMany([
                makeTemplate({ id: 'sys-tpl', isSystem: true, workspaceId: null }),
                makeTemplate({ id: 'ws-tpl', isSystem: false, workspaceId: 'workspace-1' })
            ]);

        const res = await request(createApp()).get('/templates');

        expect(res.status).toBe(200);
        expect(res.body).toHaveLength(2);
    });

    it('does not return templates from other workspaces', async () => {
        await db
            .mongoClient()
            .db()
            .collection(config.db.collections.templates)
            .insertOne(makeTemplate({ id: 'other-ws', isSystem: false, workspaceId: 'workspace-other' }));

        const res = await request(createApp()).get('/templates');

        expect(res.status).toBe(200);
        expect(res.body).toHaveLength(0);
    });

    it('filters by category when query param is provided', async () => {
        await db
            .mongoClient()
            .db()
            .collection(config.db.collections.templates)
            .insertMany([
                makeTemplate({ id: 'tpl-announcement', category: 'announcement' }),
                makeTemplate({ id: 'tpl-promotion', category: 'promotion' })
            ]);

        const res = await request(createApp()).get('/templates?category=announcement');

        expect(res.status).toBe(200);
        expect(res.body).toHaveLength(1);
        expect(res.body[0].id).toBe('tpl-announcement');
    });
});

describe('GET /templates/:templateId', () => {
    it('returns 404 for unknown template', async () => {
        const res = await request(createApp()).get('/templates/nonexistent');
        expect(res.status).toBe(404);
    });

    it('returns a system template by id', async () => {
        await db.mongoClient().db().collection(config.db.collections.templates).insertOne(makeTemplate());

        const res = await request(createApp()).get('/templates/tpl-1');

        expect(res.status).toBe(200);
        expect(res.body.id).toBe('tpl-1');
    });

    it('returns a workspace template for the correct workspace', async () => {
        await db
            .mongoClient()
            .db()
            .collection(config.db.collections.templates)
            .insertOne(makeTemplate({ id: 'ws-tpl', isSystem: false, workspaceId: 'workspace-1' }));

        const res = await request(createApp()).get('/templates/ws-tpl');

        expect(res.status).toBe(200);
        expect(res.body.id).toBe('ws-tpl');
    });

    it('returns 404 for a template from a different workspace', async () => {
        await db
            .mongoClient()
            .db()
            .collection(config.db.collections.templates)
            .insertOne(makeTemplate({ id: 'other-ws', isSystem: false, workspaceId: 'workspace-other' }));

        const res = await request(createApp()).get('/templates/other-ws');

        expect(res.status).toBe(404);
    });
});
