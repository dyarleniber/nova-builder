import request from 'supertest';
import express from 'express';
import type { Request } from 'express';
import { createInMemoryDatabase, config, dropCollections } from '../db.js';
import type { Database, PostDocument } from '../../../src/types.js';
import { findPostFactory } from '../../../src/collections/findPost.js';
import { updatePostFactory } from '../../../src/collections/updatePost.js';
import { insertAuditLogFactory } from '../../../src/collections/insertAuditLog.js';
import { patchPostFactory } from '../../../src/routes/patchPost.js';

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

const getCurrentDate = () => new Date('2024-01-01T00:00:00.000Z');

const createApp = () => {
    const findPost = findPostFactory({ mongoClient: db.mongoClient, config });
    const updatePost = updatePostFactory({ mongoClient: db.mongoClient, config, getCurrentDate });
    const insertAuditLog = insertAuditLogFactory({ mongoClient: db.mongoClient, config, getCurrentDate });
    const patchPost = patchPostFactory({ findPost, updatePost, insertAuditLog });

    const app = express();
    app.use(express.json());
    app.use((req: Request, _res, next) => {
        (req as Request & { workspaceId: string }).workspaceId = 'workspace-1';
        next();
    });
    app.patch('/posts/:postId', patchPost);
    return app;
};

const seedPost = async (overrides: Partial<PostDocument> = {}) => {
    const now = new Date('2024-01-01T00:00:00.000Z');
    const post: Omit<PostDocument, '_id'> = {
        id: 'post-1',
        workspaceId: 'workspace-1',
        status: 'needs_approval',
        caption: 'Original caption',
        hashtags: ['original'],
        imageUrl: null,
        imagePrompt: null,
        pillar: 'Education',
        scheduledAt: null,
        publishedAt: null,
        sharedAt: null,
        platform: 'instagram',
        generationJobId: null,
        revisions: [],
        createdAt: now,
        updatedAt: now,
        ...overrides
    };
    await db.mongoClient().db().collection(config.db.collections.posts).insertOne(post);
    return post;
};

describe('PATCH /posts/:postId', () => {
    it('returns 404 when the post does not exist', async () => {
        const res = await request(createApp()).patch('/posts/nonexistent').send({ caption: 'New caption' });
        expect(res.status).toBe(404);
    });

    it('updates the post caption and appends a revision', async () => {
        await seedPost();

        const res = await request(createApp()).patch('/posts/post-1').send({ caption: 'Updated caption' });

        expect(res.status).toBe(200);
        expect(res.body.caption).toBe('Updated caption');
        expect(res.body.revisions).toHaveLength(1);
        expect(res.body.revisions[0].editedBy).toBe('user');
    });

    it('returns 400 for invalid payload', async () => {
        const res = await request(createApp()).patch('/posts/post-1').send({ caption: 123 });
        expect(res.status).toBe(400);
    });

    it('writes an audit log entry on update', async () => {
        await seedPost();
        await request(createApp()).patch('/posts/post-1').send({ caption: 'Audited caption' });

        const log = await db
            .mongoClient()
            .db()
            .collection(config.db.collections.auditLogs)
            .findOne({ entityId: 'post-1', action: 'patch' });

        expect(log).toBeTruthy();
        expect(log?.before).toEqual(expect.objectContaining({ caption: 'Original caption' }));
    });
});
