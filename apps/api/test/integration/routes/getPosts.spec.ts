import request from 'supertest';
import express from 'express';
import type { Request } from 'express';
import { createInMemoryDatabase, config, dropCollections } from '../db.js';
import type { Database, PostDocument } from '../../../src/types.js';
import { findPostsFactory } from '../../../src/collections/findPosts.js';
import { getPostsFactory } from '../../../src/routes/getPosts.js';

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
    const findPosts = findPostsFactory({ mongoClient: db.mongoClient, config });
    const getPosts = getPostsFactory({ findPosts });

    const app = express();
    app.use(express.json());
    app.use((req: Request, _res, next) => {
        (req as Request & { workspaceId: string }).workspaceId = 'workspace-1';
        next();
    });
    app.get('/posts', getPosts);
    return app;
};

const makePost = (overrides: Partial<PostDocument> = {}): Omit<PostDocument, '_id'> => {
    const now = new Date('2024-01-01T00:00:00.000Z');
    return {
        id: 'post-1',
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
        generationJobId: 'job-1',
        revisions: [],
        createdAt: now,
        updatedAt: now,
        ...overrides
    };
};

describe('GET /posts', () => {
    it('returns 200 with empty array when no posts exist', async () => {
        const res = await request(createApp()).get('/posts');
        expect(res.status).toBe(200);
        expect(res.body).toEqual([]);
    });

    it('returns all non-deleted posts for the workspace', async () => {
        await db
            .mongoClient()
            .db()
            .collection(config.db.collections.posts)
            .insertMany([makePost(), makePost({ id: 'post-2', caption: 'Second post' })]);

        const res = await request(createApp()).get('/posts');

        expect(res.status).toBe(200);
        expect(res.body).toHaveLength(2);
    });

    it('filters posts by status query param', async () => {
        await db
            .mongoClient()
            .db()
            .collection(config.db.collections.posts)
            .insertMany([makePost(), makePost({ id: 'post-2', status: 'approved' })]);

        const res = await request(createApp()).get('/posts?status=approved');

        expect(res.status).toBe(200);
        expect(res.body).toHaveLength(1);
        expect(res.body[0].id).toBe('post-2');
    });

    it('does not return deleted posts', async () => {
        await db
            .mongoClient()
            .db()
            .collection(config.db.collections.posts)
            .insertMany([makePost(), makePost({ id: 'post-2', status: 'deleted' })]);

        const res = await request(createApp()).get('/posts');

        expect(res.status).toBe(200);
        expect(res.body).toHaveLength(1);
    });
});
