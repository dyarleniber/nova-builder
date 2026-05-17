import request from 'supertest';
import express from 'express';
import type { Request } from 'express';
import { createInMemoryDatabase, config, dropCollections } from '../db.js';
import type { Database } from '../db.js';
import { postCompleteOnboardingFactory } from '../../../src/routes/postCompleteOnboarding.js';

const USER_ID = 'user-1';
const WORKSPACE_ID = 'workspace-1';
const FIXED_DATE = new Date('2024-06-15T10:00:00.000Z');
const INITIAL_DATE = new Date('2024-01-01T00:00:00.000Z');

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

const createApp = () => {
    const getCurrentDate = () => FIXED_DATE;
    const postCompleteOnboarding = postCompleteOnboardingFactory({
        mongoClient: database.mongoClient,
        config,
        getCurrentDate
    });
    const app = express();
    app.use(express.json());
    app.use((req, _res, next) => {
        (req as Request & { userId: string; workspaceId: string }).userId = USER_ID;
        (req as Request & { userId: string; workspaceId: string }).workspaceId = WORKSPACE_ID;
        next();
    });
    app.post('/onboarding/complete', postCompleteOnboarding);
    return app;
};

describe('POST /onboarding/complete', () => {
    it('returns 200 { ok: true } and sets completedAt on the onboarding state', async () => {
        await database
            .mongoClient()
            .db()
            .collection(config.db.collections.onboardingStates)
            .insertOne({
                id: 'onboarding-1',
                workspaceId: WORKSPACE_ID,
                currentStep: 8,
                completedSteps: [1, 2, 3, 4, 5, 6, 7, 8],
                partialAnswers: {},
                completedAt: null,
                createdAt: INITIAL_DATE,
                updatedAt: INITIAL_DATE
            });

        const app = createApp();

        const res = await request(app).post('/onboarding/complete').send();

        expect(res.status).toBe(200);
        expect(res.body).toEqual({ ok: true });

        const doc = await database
            .mongoClient()
            .db()
            .collection(config.db.collections.onboardingStates)
            .findOne({ workspaceId: WORKSPACE_ID });
        expect(doc?.completedAt).toEqual(FIXED_DATE);
        expect(doc?.updatedAt).toEqual(FIXED_DATE);
    });
});
