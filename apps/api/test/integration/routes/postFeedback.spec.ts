import request from 'supertest';
import express from 'express';
import type { Request } from 'express';
import { createInMemoryDatabase, config, dropCollections } from '../db.js';
import type { Database } from '../db.js';
import { postFeedbackFactory } from '../../../src/routes/postFeedback.js';
import type { FeedbackDocument } from '../../../src/types.js';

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
    const postFeedback = postFeedbackFactory({ mongoClient: db.mongoClient, config });

    const app = express();
    app.use(express.json());
    app.use((req: Request, _res, next) => {
        (req as Request & { userId: string; workspaceId: string }).userId = 'user-1';
        (req as Request & { userId: string; workspaceId: string }).workspaceId = 'workspace-1';
        next();
    });
    app.post('/feedback', postFeedback);
    return app;
};

describe('POST /feedback', () => {
    it('creates feedback and returns 201', async () => {
        const res = await request(createApp())
            .post('/feedback')
            .send({ rating: 4, text: 'Great tool!', route: '/calendar' });

        expect(res.status).toBe(201);
        expect(res.body.rating).toBe(4);
        expect(res.body.text).toBe('Great tool!');
        expect(res.body.route).toBe('/calendar');
        expect(res.body.userId).toBe('user-1');
        expect(res.body.workspaceId).toBe('workspace-1');
        expect(res.body.id).toBeDefined();
    });

    it('creates feedback without optional fields', async () => {
        const res = await request(createApp()).post('/feedback').send({ rating: 5 });

        expect(res.status).toBe(201);
        expect(res.body.rating).toBe(5);
        expect(res.body.text).toBeNull();
        expect(res.body.route).toBeNull();
    });

    it('persists feedback to the database', async () => {
        await request(createApp()).post('/feedback').send({ rating: 3, text: 'Could be better' });

        const doc = await db
            .mongoClient()
            .db()
            .collection<FeedbackDocument>(config.db.collections.feedback)
            .findOne({ workspaceId: 'workspace-1' });

        expect(doc?.rating).toBe(3);
        expect(doc?.text).toBe('Could be better');
    });

    it('returns 400 when rating is missing', async () => {
        const res = await request(createApp()).post('/feedback').send({ text: 'No rating' });
        expect(res.status).toBe(400);
        expect(res.body.error.code).toBe('VALIDATION_ERROR');
    });

    it('returns 400 when rating is out of range', async () => {
        const res = await request(createApp()).post('/feedback').send({ rating: 6 });
        expect(res.status).toBe(400);
        expect(res.body.error.code).toBe('VALIDATION_ERROR');
    });
});
