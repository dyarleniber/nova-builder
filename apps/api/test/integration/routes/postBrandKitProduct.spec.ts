import request from 'supertest';
import express from 'express';
import type { Request } from 'express';
import { createInMemoryDatabase, config, dropCollections } from '../db.js';
import type { Database } from '../db.js';
import { postBrandKitProductFactory } from '../../../src/routes/postBrandKitProduct.js';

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
    const postBrandKitProduct = postBrandKitProductFactory({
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
    app.post('/brand-kit/products', postBrandKitProduct);
    return app;
};

describe('POST /brand-kit/products', () => {
    it('creates a product and returns 201 with the product', async () => {
        const app = createApp();

        const res = await request(app).post('/brand-kit/products').send({ name: 'My Product' });

        expect(res.status).toBe(201);
        expect(res.body.id).toBeDefined();
        expect(res.body.name).toBe('My Product');
        expect(res.body.workspaceId).toBe('workspace-1');
    });

    it('sets sortOrder equal to the existing product count', async () => {
        const app = createApp();

        const res1 = await request(app).post('/brand-kit/products').send({ name: 'First Product' });

        expect(res1.status).toBe(201);
        expect(res1.body.sortOrder).toBe(0);

        const res2 = await request(app).post('/brand-kit/products').send({ name: 'Second Product' });

        expect(res2.status).toBe(201);
        expect(res2.body.sortOrder).toBe(1);
    });

    it('returns 400 VALIDATION_ERROR when name is empty string', async () => {
        const app = createApp();

        const res = await request(app).post('/brand-kit/products').send({ name: '' });

        expect(res.status).toBe(400);
        expect(res.body.error.code).toBe('VALIDATION_ERROR');
    });

    it('returns 400 VALIDATION_ERROR when name is missing', async () => {
        const app = createApp();

        const res = await request(app).post('/brand-kit/products').send({});

        expect(res.status).toBe(400);
        expect(res.body.error.code).toBe('VALIDATION_ERROR');
    });
});
