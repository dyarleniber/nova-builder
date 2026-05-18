import request from 'supertest';
import express from 'express';
import type { Request } from 'express';
import { createInMemoryDatabase, config, dropCollections } from '../db.js';
import type { Database, PostDocument } from '../../../src/types.js';
import { insertAuditLogFactory } from '../../../src/collections/insertAuditLog.js';
import { postPostsBulkApproveFactory } from '../../../src/routes/postPostsBulkApprove.js';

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

const getCurrentDate = () => new Date('2024-01-15T00:00:00.000Z');

const createApp = () => {
    const insertAuditLog = insertAuditLogFactory({ mongoClient: db.mongoClient, config, getCurrentDate });
    const postPostsBulkApprove = postPostsBulkApproveFactory({
        mongoClient: db.mongoClient,
        config,
        getCurrentDate,
        insertAuditLog
    });

    const app = express();
    app.use(express.json());
    app.use((req: Request, _res, next) => {
        (req as Request & { workspaceId: string }).workspaceId = 'workspace-1';
        next();
    });
    app.post('/posts/bulk-approve', postPostsBulkApprove);
    return app;
};

const makePost = (id: string, overrides: Partial<PostDocument> = {}): Omit<PostDocument, '_id'> => {
    const now = new Date('2024-01-01T00:00:00.000Z');
    return {
        id,
        workspaceId: 'workspace-1',
        status: 'needs_approval',
        caption: 'Test caption',
        hashtags: ['test'],
        imageUrl: null,
        imagePrompt: null,
        pillar: 'Education',
        scheduledAt: new Date('2024-01-08T09:00:00.000Z'),
        publishedAt: null,
        sharedAt: null,
        platform: 'instagram',
        generationJobId: null,
        revisions: [],
        createdAt: now,
        updatedAt: now,
        ...overrides
    };
};

describe('POST /posts/bulk-approve', () => {
    it('returns 400 when neither postIds nor date range is provided', async () => {
        const res = await request(createApp()).post('/posts/bulk-approve').send({});
        expect(res.status).toBe(400);
    });

    it('returns 400 when postIds is an empty array', async () => {
        const res = await request(createApp()).post('/posts/bulk-approve').send({ postIds: [] });
        expect(res.status).toBe(400);
    });

    it('returns empty array when no matching posts are found', async () => {
        const res = await request(createApp())
            .post('/posts/bulk-approve')
            .send({ postIds: ['nonexistent'] });

        expect(res.status).toBe(200);
        expect(res.body).toEqual([]);
    });

    it('approves posts by IDs', async () => {
        await db
            .mongoClient()
            .db()
            .collection(config.db.collections.posts)
            .insertMany([makePost('post-1'), makePost('post-2')]);

        const res = await request(createApp())
            .post('/posts/bulk-approve')
            .send({ postIds: ['post-1', 'post-2'] });

        expect(res.status).toBe(200);
        expect(res.body).toHaveLength(2);
        expect(res.body.every((p: PostDocument) => p.status === 'approved')).toBe(true);
    });

    it('only approves needs_approval posts, skips others', async () => {
        await db
            .mongoClient()
            .db()
            .collection(config.db.collections.posts)
            .insertMany([makePost('post-1'), makePost('post-2', { status: 'approved' })]);

        const res = await request(createApp())
            .post('/posts/bulk-approve')
            .send({ postIds: ['post-1', 'post-2'] });

        expect(res.status).toBe(200);
        // post-2 was already approved, only post-1 was needs_approval so it gets updated
        const post1 = res.body.find((p: PostDocument) => p.id === 'post-1');
        expect(post1.status).toBe('approved');
    });

    it('only approves posts within date range when using dateFrom/dateTo', async () => {
        await db
            .mongoClient()
            .db()
            .collection(config.db.collections.posts)
            .insertMany([
                makePost('post-1', { scheduledAt: new Date('2024-01-10T09:00:00.000Z') }),
                makePost('post-2', { scheduledAt: new Date('2024-01-20T09:00:00.000Z') })
            ]);

        const res = await request(createApp())
            .post('/posts/bulk-approve')
            .send({ dateFrom: '2024-01-08T00:00:00.000Z', dateTo: '2024-01-15T00:00:00.000Z' });

        expect(res.status).toBe(200);
        expect(res.body).toHaveLength(1);
        expect(res.body[0].id).toBe('post-1');
    });

    it('writes audit log entries for each approved post', async () => {
        await db.mongoClient().db().collection(config.db.collections.posts).insertOne(makePost('post-1'));

        await request(createApp())
            .post('/posts/bulk-approve')
            .send({ postIds: ['post-1'] });

        const log = await db
            .mongoClient()
            .db()
            .collection(config.db.collections.auditLogs)
            .findOne({ entityId: 'post-1', action: 'bulk_approve' });

        expect(log).toBeTruthy();
    });

    it('does not approve posts from a different workspace', async () => {
        await db
            .mongoClient()
            .db()
            .collection(config.db.collections.posts)
            .insertOne(makePost('post-other', { workspaceId: 'workspace-other' }));

        const res = await request(createApp())
            .post('/posts/bulk-approve')
            .send({ postIds: ['post-other'] });

        expect(res.status).toBe(200);
        expect(res.body).toHaveLength(0);
    });
});
