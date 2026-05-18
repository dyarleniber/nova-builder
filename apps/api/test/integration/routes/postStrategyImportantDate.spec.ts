import request from 'supertest';
import express from 'express';
import type { Request } from 'express';
import { createInMemoryDatabase, config, dropCollections } from '../db.js';
import type { Database } from '../db.js';
import { postStrategyImportantDateFactory } from '../../../src/routes/postStrategyImportantDate.js';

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
    const postStrategyImportantDate = postStrategyImportantDateFactory({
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
    app.post('/strategy/important-dates', postStrategyImportantDate);
    return app;
};

describe('POST /strategy/important-dates', () => {
    it('creates a new important date and returns 201', async () => {
        const res = await request(createApp())
            .post('/strategy/important-dates')
            .send({ label: 'Summer sale', date: '2024-07-15', type: 'promote' });

        expect(res.status).toBe(201);
        expect(res.body.label).toBe('Summer sale');
        expect(res.body.date).toBe('2024-07-15');
        expect(res.body.type).toBe('promote');
        expect(res.body.id).toBeDefined();
    });

    it('persists the date to the strategy document', async () => {
        await request(createApp())
            .post('/strategy/important-dates')
            .send({ label: 'Anniversary', date: '2024-09-03', type: 'celebrate' });

        const strategy = await db
            .mongoClient()
            .db()
            .collection(config.db.collections.strategies)
            .findOne({ workspaceId: 'workspace-1' });

        expect(strategy?.importantDates).toHaveLength(1);
        expect(strategy?.importantDates[0].label).toBe('Anniversary');
    });

    it('upserts strategy if none exists', async () => {
        const res = await request(createApp())
            .post('/strategy/important-dates')
            .send({ label: 'Launch day', date: '2024-03-01', type: 'promote' });

        expect(res.status).toBe(201);

        const count = await db
            .mongoClient()
            .db()
            .collection(config.db.collections.strategies)
            .countDocuments({ workspaceId: 'workspace-1' });

        expect(count).toBe(1);
    });

    it('returns 400 when label is missing', async () => {
        const res = await request(createApp())
            .post('/strategy/important-dates')
            .send({ date: '2024-07-15', type: 'promote' });

        expect(res.status).toBe(400);
        expect(res.body.error.code).toBe('VALIDATION_ERROR');
    });

    it('returns 400 when date format is invalid', async () => {
        const res = await request(createApp())
            .post('/strategy/important-dates')
            .send({ label: 'Test', date: 'not-a-date', type: 'promote' });

        expect(res.status).toBe(400);
        expect(res.body.error.code).toBe('VALIDATION_ERROR');
    });

    it('returns 400 when type is invalid', async () => {
        const res = await request(createApp())
            .post('/strategy/important-dates')
            .send({ label: 'Test', date: '2024-07-15', type: 'unknown' });

        expect(res.status).toBe(400);
        expect(res.body.error.code).toBe('VALIDATION_ERROR');
    });
});
