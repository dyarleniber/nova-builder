import request from 'supertest';
import express from 'express';
import type { Request } from 'express';
import { createInMemoryDatabase, config, dropCollections } from '../db.js';
import type { Database } from '../../../src/types.js';
import { postGenerateFeedbackFactory } from '../../../src/routes/postGenerateFeedback.js';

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
    const postGenerateFeedback = postGenerateFeedbackFactory({
        mongoClient: db.mongoClient,
        config,
        getCurrentDate
    });

    const app = express();
    app.use(express.json());
    app.use((req: Request, _res, next) => {
        (req as Request & { workspaceId: string }).workspaceId = 'workspace-1';
        next();
    });
    app.post('/generate/feedback', postGenerateFeedback);
    return app;
};

describe('POST /generate/feedback', () => {
    it('returns 400 for invalid payload', async () => {
        const res = await request(createApp()).post('/generate/feedback').send({ postId: 'p1' });
        expect(res.status).toBe(400);
    });

    it('returns 400 for invalid feedbackType', async () => {
        const res = await request(createApp())
            .post('/generate/feedback')
            .send({ postId: 'p1', feedbackType: 'invalid-type' });
        expect(res.status).toBe(400);
    });

    it('records feedback and returns 201 with an id', async () => {
        const res = await request(createApp())
            .post('/generate/feedback')
            .send({ postId: 'post-1', feedbackType: 'kept-as-is' });

        expect(res.status).toBe(201);
        expect(res.body).toHaveProperty('id');
    });

    it('persists the feedback document to the database', async () => {
        await request(createApp())
            .post('/generate/feedback')
            .send({ postId: 'post-1', feedbackType: 'edited-heavily', reason: 'Caption was too long' });

        const doc = await db
            .mongoClient()
            .db()
            .collection(config.db.collections.generationFeedback)
            .findOne({ postId: 'post-1', workspaceId: 'workspace-1' });

        expect(doc).toMatchObject({
            postId: 'post-1',
            workspaceId: 'workspace-1',
            feedbackType: 'edited-heavily',
            reason: 'Caption was too long'
        });
    });

    it('stores null reason when not provided', async () => {
        await request(createApp()).post('/generate/feedback').send({ postId: 'post-1', feedbackType: 'rejected' });

        const doc = await db
            .mongoClient()
            .db()
            .collection(config.db.collections.generationFeedback)
            .findOne({ postId: 'post-1' });

        expect(doc?.reason).toBeNull();
    });
});
