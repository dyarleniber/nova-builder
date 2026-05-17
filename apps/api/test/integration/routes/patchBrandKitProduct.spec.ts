import request from 'supertest';
import express from 'express';
import type { Request } from 'express';
import { createInMemoryDatabase, config, dropCollections } from '../db.js';
import type { Database } from '../db.js';
import { patchBrandKitProductFactory } from '../../../src/routes/patchBrandKitProduct.js';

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
    const patchBrandKitProduct = patchBrandKitProductFactory({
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
    app.patch('/brand-kit/products/:productId', patchBrandKitProduct);
    return app;
};

const insertProduct = async () => {
    const now = new Date('2024-01-01T00:00:00.000Z');
    await db.mongoClient().db().collection(config.db.collections.products).insertOne({
        id: 'prod-1',
        workspaceId: 'workspace-1',
        name: 'Original Name',
        description: null,
        price: null,
        url: null,
        promoteInNextCampaign: false,
        sortOrder: 0,
        createdAt: now,
        updatedAt: now
    });
};

describe('PATCH /brand-kit/products/:productId', () => {
    it('returns 200 with updated product when valid payload is given', async () => {
        await insertProduct();
        const app = createApp();

        const res = await request(app).patch('/brand-kit/products/prod-1').send({ name: 'Updated Name' });

        expect(res.status).toBe(200);
        expect(res.body.id).toBe('prod-1');
        expect(res.body.name).toBe('Updated Name');
        expect(res.body.workspaceId).toBe('workspace-1');
    });

    it('returns 404 when the productId does not exist in the workspace', async () => {
        const app = createApp();

        const res = await request(app).patch('/brand-kit/products/non-existent-id').send({ name: 'Some Name' });

        expect(res.status).toBe(404);
        expect(res.body.error.code).toBe('NOT_FOUND');
    });

    it('returns 400 VALIDATION_ERROR when name is empty string', async () => {
        await insertProduct();
        const app = createApp();

        const res = await request(app).patch('/brand-kit/products/prod-1').send({ name: '' });

        expect(res.status).toBe(400);
        expect(res.body.error.code).toBe('VALIDATION_ERROR');
    });
});
