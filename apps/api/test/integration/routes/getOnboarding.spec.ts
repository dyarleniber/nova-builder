import request from 'supertest';
import express from 'express';
import type { Request } from 'express';
import { createInMemoryDatabase, config, dropCollections } from '../db.js';
import type { Database } from '../db.js';
import { getOnboardingFactory } from '../../../src/routes/getOnboarding.js';
import { findOnboardingStateFactory } from '../../../src/collections/findOnboardingState.js';

const USER_ID = 'user-1';
const WORKSPACE_ID = 'workspace-1';
const FIXED_DATE = new Date('2024-01-01T00:00:00.000Z');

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
    const findOnboardingState = findOnboardingStateFactory({ mongoClient: database.mongoClient, config });
    const getOnboarding = getOnboardingFactory({ findOnboardingState });
    const app = express();
    app.use(express.json());
    app.use((req, _res, next) => {
        (req as Request & { userId: string; workspaceId: string }).userId = USER_ID;
        (req as Request & { userId: string; workspaceId: string }).workspaceId = WORKSPACE_ID;
        next();
    });
    app.get('/onboarding', getOnboarding);
    return app;
};

describe('GET /onboarding', () => {
    it('returns 404 when no onboarding state exists for the workspace', async () => {
        const app = createApp();

        const res = await request(app).get('/onboarding');

        expect(res.status).toBe(404);
        expect(res.body.error.code).toBe('NOT_FOUND');
    });

    it('returns the onboarding state when it exists', async () => {
        await database
            .mongoClient()
            .db()
            .collection(config.db.collections.onboardingStates)
            .insertOne({
                id: 'onboarding-1',
                workspaceId: WORKSPACE_ID,
                currentStep: 2,
                completedSteps: [1],
                partialAnswers: {},
                completedAt: null,
                createdAt: FIXED_DATE,
                updatedAt: FIXED_DATE
            });

        const app = createApp();

        const res = await request(app).get('/onboarding');

        expect(res.status).toBe(200);
        expect(res.body.workspaceId).toBe(WORKSPACE_ID);
        expect(res.body.currentStep).toBe(2);
        expect(res.body.completedSteps).toEqual([1]);
    });
});
