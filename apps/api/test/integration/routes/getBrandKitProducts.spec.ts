import request from 'supertest';
import express from 'express';
import type { Request } from 'express';
import { createInMemoryDatabase, config, dropCollections } from '../db.js';
import type { Database } from '../db.js';
import { findProductsFactory } from '../../../src/collections/findProducts.js';
import { getBrandKitProductsFactory } from '../../../src/routes/getBrandKitProducts.js';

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

const createApp = () => {
    const findProducts = findProductsFactory({ mongoClient: db.mongoClient, config });
    const getBrandKitProducts = getBrandKitProductsFactory({ findProducts });

    const app = express();
    app.use(express.json());
    app.use((req: Request, _res, next) => {
        (req as Request & { userId: string; workspaceId: string }).userId = 'user-1';
        (req as Request & { userId: string; workspaceId: string }).workspaceId = 'workspace-1';
        next();
    });
    app.get('/brand-kit/products', getBrandKitProducts);
    return app;
};

describe('GET /brand-kit/products', () => {
    it('returns empty array when no products exist', async () => {
        const app = createApp();

        const res = await request(app).get('/brand-kit/products');

        expect(res.status).toBe(200);
        expect(res.body).toEqual([]);
    });

    it('returns products sorted by sortOrder ascending', async () => {
        const now = new Date();
        await db
            .mongoClient()
            .db()
            .collection(config.db.collections.products)
            .insertMany([
                {
                    id: 'prod-2',
                    workspaceId: 'workspace-1',
                    name: 'Product B',
                    sortOrder: 2,
                    createdAt: now,
                    updatedAt: now
                },
                {
                    id: 'prod-1',
                    workspaceId: 'workspace-1',
                    name: 'Product A',
                    sortOrder: 1,
                    createdAt: now,
                    updatedAt: now
                }
            ]);

        const app = createApp();

        const res = await request(app).get('/brand-kit/products');

        expect(res.status).toBe(200);
        expect(res.body).toHaveLength(2);
        expect(res.body[0].id).toBe('prod-1');
        expect(res.body[1].id).toBe('prod-2');
    });
});
