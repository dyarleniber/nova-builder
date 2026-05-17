import request from 'supertest';
import express from 'express';
import type { Request } from 'express';
import { createInMemoryDatabase, config, dropCollections } from '../db.js';
import type { Database } from '../db.js';
import { patchBrandKitFactory } from '../../../src/routes/patchBrandKit.js';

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
    const patchBrandKit = patchBrandKitFactory({ mongoClient: database.mongoClient, config, getCurrentDate });
    const app = express();
    app.use(express.json());
    app.use((req, _res, next) => {
        (req as Request & { userId: string; workspaceId: string }).userId = USER_ID;
        (req as Request & { userId: string; workspaceId: string }).workspaceId = WORKSPACE_ID;
        next();
    });
    app.patch('/brand-kit', patchBrandKit);
    return app;
};

describe('PATCH /brand-kit', () => {
    it('creates a new brand kit when none exists (upsert) and returns 200 with the brand kit', async () => {
        const app = createApp();

        const res = await request(app).patch('/brand-kit').send({ businessName: 'New Business', industry: 'Retail' });

        expect(res.status).toBe(200);
        expect(res.body.workspaceId).toBe(WORKSPACE_ID);
        expect(res.body.businessName).toBe('New Business');
        expect(res.body.industry).toBe('Retail');

        const count = await database
            .mongoClient()
            .db()
            .collection(config.db.collections.brandKits)
            .countDocuments({ workspaceId: WORKSPACE_ID });
        expect(count).toBe(1);
    });

    it('updates existing brand kit fields and verifies businessName changed in DB', async () => {
        await database.mongoClient().db().collection(config.db.collections.brandKits).insertOne({
            id: 'brand-kit-1',
            workspaceId: WORKSPACE_ID,
            businessName: 'Old Name',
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
            guidelines: null,
            confidence: null,
            createdAt: FIXED_DATE,
            updatedAt: FIXED_DATE
        });

        const app = createApp();

        const res = await request(app).patch('/brand-kit').send({ businessName: 'Updated Name' });

        expect(res.status).toBe(200);
        expect(res.body.businessName).toBe('Updated Name');

        const doc = await database
            .mongoClient()
            .db()
            .collection(config.db.collections.brandKits)
            .findOne({ workspaceId: WORKSPACE_ID });
        expect(doc?.businessName).toBe('Updated Name');
    });

    it('returns 400 VALIDATION_ERROR when businessName is empty string', async () => {
        const app = createApp();

        const res = await request(app).patch('/brand-kit').send({ businessName: '' });

        expect(res.status).toBe(400);
        expect(res.body.error.code).toBe('VALIDATION_ERROR');
    });
});
