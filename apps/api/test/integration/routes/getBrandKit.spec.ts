import request from 'supertest';
import express from 'express';
import type { Request } from 'express';
import { createInMemoryDatabase, config, dropCollections } from '../db.js';
import type { Database } from '../db.js';
import { getBrandKitFactory } from '../../../src/routes/getBrandKit.js';
import { findBrandKitFactory } from '../../../src/collections/findBrandKit.js';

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
    const findBrandKit = findBrandKitFactory({ mongoClient: database.mongoClient, config });
    const getBrandKit = getBrandKitFactory({ findBrandKit });
    const app = express();
    app.use(express.json());
    app.use((req, _res, next) => {
        (req as Request & { userId: string; workspaceId: string }).userId = USER_ID;
        (req as Request & { userId: string; workspaceId: string }).workspaceId = WORKSPACE_ID;
        next();
    });
    app.get('/brand-kit', getBrandKit);
    return app;
};

describe('GET /brand-kit', () => {
    it('returns null (200) when no brand kit exists', async () => {
        const app = createApp();

        const res = await request(app).get('/brand-kit');

        expect(res.status).toBe(200);
        expect(res.body).toBeNull();
    });

    it('returns the brand kit document when it exists', async () => {
        await database
            .mongoClient()
            .db()
            .collection(config.db.collections.brandKits)
            .insertOne({
                id: 'brand-kit-1',
                workspaceId: WORKSPACE_ID,
                businessName: 'Acme Corp',
                industry: 'Technology',
                description: null,
                primaryColor: '#FF0000',
                secondaryColor: null,
                accentColor: null,
                logoUrl: null,
                fontFamily: null,
                visualStyle: null,
                tone: ['professional'],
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

        const res = await request(app).get('/brand-kit');

        expect(res.status).toBe(200);
        expect(res.body.workspaceId).toBe(WORKSPACE_ID);
        expect(res.body.businessName).toBe('Acme Corp');
        expect(res.body.industry).toBe('Technology');
        expect(res.body.tone).toEqual(['professional']);
    });
});
