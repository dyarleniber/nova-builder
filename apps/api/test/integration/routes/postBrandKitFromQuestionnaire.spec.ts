import request from 'supertest';
import express from 'express';
import type { Request } from 'express';
import { createInMemoryDatabase, config, dropCollections } from '../db.js';
import type { Database } from '../db.js';
import { postBrandKitFromQuestionnaireFactory } from '../../../src/routes/postBrandKitFromQuestionnaire.js';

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
    const postBrandKitFromQuestionnaire = postBrandKitFromQuestionnaireFactory({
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
    app.post('/brand-kit/from-questionnaire', postBrandKitFromQuestionnaire);
    return app;
};

const validPayload = {
    businessName: 'Acme Corp',
    industry: 'Technology',
    description: 'A tech company',
    tone: ['professional', 'friendly'],
    writingStyle: 'conversational',
    targetAudience: 'SMBs',
    audienceAge: '25-45',
    audienceLocation: 'USA',
    competitors: ['CompetitorA', 'CompetitorB']
};

describe('POST /brand-kit/from-questionnaire', () => {
    it('creates a brand kit from questionnaire data and verifies all fields saved', async () => {
        const app = createApp();

        const res = await request(app).post('/brand-kit/from-questionnaire').send(validPayload);

        expect(res.status).toBe(200);
        expect(res.body.workspaceId).toBe(WORKSPACE_ID);
        expect(res.body.businessName).toBe('Acme Corp');
        expect(res.body.industry).toBe('Technology');
        expect(res.body.description).toBe('A tech company');
        expect(res.body.tone).toEqual(['professional', 'friendly']);
        expect(res.body.writingStyle).toBe('conversational');
        expect(res.body.targetAudience).toBe('SMBs');
        expect(res.body.audienceAge).toBe('25-45');
        expect(res.body.audienceLocation).toBe('USA');
        expect(res.body.competitors).toEqual(['CompetitorA', 'CompetitorB']);

        const doc = await database
            .mongoClient()
            .db()
            .collection(config.db.collections.brandKits)
            .findOne({ workspaceId: WORKSPACE_ID });
        expect(doc?.businessName).toBe('Acme Corp');
        expect(doc?.tone).toEqual(['professional', 'friendly']);
    });

    it('returns 400 VALIDATION_ERROR when required businessName is missing', async () => {
        const app = createApp();
        const { businessName: _omit, ...payloadWithoutBusinessName } = validPayload;

        const res = await request(app).post('/brand-kit/from-questionnaire').send(payloadWithoutBusinessName);

        expect(res.status).toBe(400);
        expect(res.body.error.code).toBe('VALIDATION_ERROR');
    });

    it('returns 400 VALIDATION_ERROR when tone array is empty', async () => {
        const app = createApp();

        const res = await request(app)
            .post('/brand-kit/from-questionnaire')
            .send({ ...validPayload, tone: [] });

        expect(res.status).toBe(400);
        expect(res.body.error.code).toBe('VALIDATION_ERROR');
    });
});
