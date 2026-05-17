import request from 'supertest';
import express from 'express';
import type { Request } from 'express';
import { createInMemoryDatabase, config, dropCollections } from '../db.js';
import type { Database } from '../db.js';
import { patchBrandKitGuidelinesFactory } from '../../../src/routes/patchBrandKitGuidelines.js';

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
    const patchBrandKitGuidelines = patchBrandKitGuidelinesFactory({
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
    app.patch('/brand-kit/guidelines', patchBrandKitGuidelines);
    return app;
};

const insertBrandKit = async (guidelines: Record<string, unknown> | null = null) => {
    await database.mongoClient().db().collection(config.db.collections.brandKits).insertOne({
        id: 'brand-kit-1',
        workspaceId: WORKSPACE_ID,
        businessName: 'Acme Corp',
        industry: null,
        description: null,
        primaryColor: null,
        secondaryColor: null,
        accentColor: null,
        logoUrl: null,
        fontFamily: null,
        visualStyle: null,
        tone: [],
        writingStyle: null,
        targetAudience: null,
        audienceAge: null,
        audienceLocation: null,
        competitors: [],
        guidelines,
        confidence: null,
        createdAt: FIXED_DATE,
        updatedAt: FIXED_DATE
    });
};

describe('PATCH /brand-kit/guidelines', () => {
    it('sets alwaysUse and avoid guidelines and verifies they are saved', async () => {
        await insertBrandKit();
        const app = createApp();

        const res = await request(app)
            .patch('/brand-kit/guidelines')
            .send({ alwaysUse: ['be concise', 'use active voice'], avoid: ['jargon', 'passive voice'] });

        expect(res.status).toBe(200);
        expect(res.body.guidelines['alwaysUse']).toEqual(['be concise', 'use active voice']);
        expect(res.body.guidelines['avoid']).toEqual(['jargon', 'passive voice']);

        const doc = await database
            .mongoClient()
            .db()
            .collection(config.db.collections.brandKits)
            .findOne({ workspaceId: WORKSPACE_ID });
        expect(doc?.guidelines?.alwaysUse).toEqual(['be concise', 'use active voice']);
        expect(doc?.guidelines?.avoid).toEqual(['jargon', 'passive voice']);
    });

    it('merges guidelines: patches existing alwaysUse while avoid stays unchanged', async () => {
        await insertBrandKit({
            alwaysUse: ['be concise'],
            avoid: ['jargon'],
            extraInstructions: ''
        });
        const app = createApp();

        const res = await request(app)
            .patch('/brand-kit/guidelines')
            .send({ alwaysUse: ['be concise', 'use active voice'] });

        expect(res.status).toBe(200);
        expect(res.body.guidelines['alwaysUse']).toEqual(['be concise', 'use active voice']);
        expect(res.body.guidelines['avoid']).toEqual(['jargon']);

        const doc = await database
            .mongoClient()
            .db()
            .collection(config.db.collections.brandKits)
            .findOne({ workspaceId: WORKSPACE_ID });
        expect(doc?.guidelines?.alwaysUse).toEqual(['be concise', 'use active voice']);
        expect(doc?.guidelines?.avoid).toEqual(['jargon']);
    });

    it('returns 400 VALIDATION_ERROR when alwaysUse is not an array', async () => {
        await insertBrandKit();
        const app = createApp();

        const res = await request(app).patch('/brand-kit/guidelines').send({ alwaysUse: 'not-an-array' });

        expect(res.status).toBe(400);
        expect(res.body.error.code).toBe('VALIDATION_ERROR');
    });
});
