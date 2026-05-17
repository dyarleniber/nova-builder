import request from 'supertest';
import express from 'express';
import type { Request } from 'express';
import { createInMemoryDatabase, config, dropCollections } from '../db.js';
import type { Database } from '../db.js';
import { patchOnboardingFactory } from '../../../src/routes/patchOnboarding.js';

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
    const getCurrentDate = () => FIXED_DATE;
    const patchOnboarding = patchOnboardingFactory({ mongoClient: database.mongoClient, config, getCurrentDate });
    const app = express();
    app.use(express.json());
    app.use((req, _res, next) => {
        (req as Request & { userId: string; workspaceId: string }).userId = USER_ID;
        (req as Request & { userId: string; workspaceId: string }).workspaceId = WORKSPACE_ID;
        next();
    });
    app.patch('/onboarding', patchOnboarding);
    return app;
};

const insertOnboardingState = async (partialAnswers: Record<string, unknown> = {}) => {
    await database.mongoClient().db().collection(config.db.collections.onboardingStates).insertOne({
        id: 'onboarding-1',
        workspaceId: WORKSPACE_ID,
        currentStep: 1,
        completedSteps: [],
        partialAnswers,
        completedAt: null,
        createdAt: FIXED_DATE,
        updatedAt: FIXED_DATE
    });
};

describe('PATCH /onboarding', () => {
    it('returns 200 { ok: true } and updates currentStep when valid payload', async () => {
        await insertOnboardingState();
        const app = createApp();

        const res = await request(app).patch('/onboarding').send({ currentStep: 3 });

        expect(res.status).toBe(200);
        expect(res.body).toEqual({ ok: true });

        const doc = await database
            .mongoClient()
            .db()
            .collection(config.db.collections.onboardingStates)
            .findOne({ workspaceId: WORKSPACE_ID });
        expect(doc?.currentStep).toBe(3);
    });

    it('returns 200 and updates completedSteps', async () => {
        await insertOnboardingState();
        const app = createApp();

        const res = await request(app)
            .patch('/onboarding')
            .send({ completedSteps: [1, 2] });

        expect(res.status).toBe(200);
        expect(res.body).toEqual({ ok: true });

        const doc = await database
            .mongoClient()
            .db()
            .collection(config.db.collections.onboardingStates)
            .findOne({ workspaceId: WORKSPACE_ID });
        expect(doc?.completedSteps).toEqual([1, 2]);
    });

    it('returns 200 and merges partialAnswers preserving existing keys', async () => {
        await insertOnboardingState({ intakePath: 'website' });
        const app = createApp();

        const res = await request(app)
            .patch('/onboarding')
            .send({ partialAnswers: { websiteIngestComplete: true } });

        expect(res.status).toBe(200);
        expect(res.body).toEqual({ ok: true });

        const doc = await database
            .mongoClient()
            .db()
            .collection(config.db.collections.onboardingStates)
            .findOne({ workspaceId: WORKSPACE_ID });
        expect(doc?.partialAnswers.intakePath).toBe('website');
        expect(doc?.partialAnswers.websiteIngestComplete).toBe(true);
    });

    it('returns 400 VALIDATION_ERROR when currentStep is out of range (0)', async () => {
        await insertOnboardingState();
        const app = createApp();

        const res = await request(app).patch('/onboarding').send({ currentStep: 0 });

        expect(res.status).toBe(400);
        expect(res.body.error.code).toBe('VALIDATION_ERROR');
    });

    it('returns 400 VALIDATION_ERROR when currentStep is out of range (9)', async () => {
        await insertOnboardingState();
        const app = createApp();

        const res = await request(app).patch('/onboarding').send({ currentStep: 9 });

        expect(res.status).toBe(400);
        expect(res.body.error.code).toBe('VALIDATION_ERROR');
    });
});
