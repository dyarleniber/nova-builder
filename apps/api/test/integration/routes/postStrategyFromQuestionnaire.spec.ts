import request from 'supertest';
import express from 'express';
import type { Request } from 'express';
import { createInMemoryDatabase, config, dropCollections } from '../db.js';
import type { Database } from '../db.js';
import { postStrategyFromQuestionnaireFactory } from '../../../src/routes/postStrategyFromQuestionnaire.js';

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
    const postStrategyFromQuestionnaire = postStrategyFromQuestionnaireFactory({
        mongoClient: db.mongoClient,
        config,
        getCurrentDate
    });

    const app = express();
    app.use(express.json());
    app.use((req: Request, _res, next) => {
        (req as Request & { userId: string; workspaceId: string }).userId = 'user-1';
        (req as Request & { userId: string; workspaceId: string }).workspaceId = 'workspace-1';
        next();
    });
    app.post('/strategy/from-questionnaire', postStrategyFromQuestionnaire);
    return app;
};

const validPayload = {
    goals: ['awareness', 'engagement'],
    platforms: ['instagram', 'facebook'],
    cadence: 'weekly'
};

describe('POST /strategy/from-questionnaire', () => {
    it('creates a strategy and returns 200 with goals, platforms, and cadence', async () => {
        const app = createApp();

        const res = await request(app).post('/strategy/from-questionnaire').send(validPayload);

        expect(res.status).toBe(200);
        expect(res.body.goals).toEqual(['awareness', 'engagement']);
        expect(res.body.platforms).toEqual(['instagram', 'facebook']);
        expect(res.body.cadence).toBe('weekly');
        expect(res.body.workspaceId).toBe('workspace-1');
        expect(res.body.id).toBeDefined();
    });

    it('upserts: calling twice replaces the strategy without creating a duplicate', async () => {
        const app = createApp();

        await request(app).post('/strategy/from-questionnaire').send(validPayload);

        const updatedPayload = { goals: ['sales'], platforms: ['linkedin'], cadence: 'daily' };
        const res2 = await request(app).post('/strategy/from-questionnaire').send(updatedPayload);

        expect(res2.status).toBe(200);
        expect(res2.body.goals).toEqual(['sales']);
        expect(res2.body.platforms).toEqual(['linkedin']);

        const count = await db
            .mongoClient()
            .db()
            .collection(config.db.collections.strategies)
            .countDocuments({ workspaceId: 'workspace-1' });

        expect(count).toBe(1);
    });

    it('returns 400 VALIDATION_ERROR when goals array is empty', async () => {
        const app = createApp();

        const res = await request(app)
            .post('/strategy/from-questionnaire')
            .send({ ...validPayload, goals: [] });

        expect(res.status).toBe(400);
        expect(res.body.error.code).toBe('VALIDATION_ERROR');
    });

    it('returns 400 VALIDATION_ERROR when platforms array is empty', async () => {
        const app = createApp();

        const res = await request(app)
            .post('/strategy/from-questionnaire')
            .send({ ...validPayload, platforms: [] });

        expect(res.status).toBe(400);
        expect(res.body.error.code).toBe('VALIDATION_ERROR');
    });
});
