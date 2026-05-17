import request from 'supertest';
import express from 'express';
import type { Request } from 'express';
import { createInMemoryDatabase, config, dropCollections } from '../db.js';
import type { Database } from '../db.js';
import { deleteBrandKitProductFactory } from '../../../src/routes/deleteBrandKitProduct.js';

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
    const deleteBrandKitProduct = deleteBrandKitProductFactory({
        mongoClient: db.mongoClient,
        config
    });

    const app = express();
    app.use(express.json());
    app.use((req: Request, _res, next) => {
        (req as Request & { userId: string; workspaceId: string }).userId = 'user-1';
        (req as Request & { userId: string; workspaceId: string }).workspaceId = 'workspace-1';
        next();
    });
    app.delete('/brand-kit/products/:productId', deleteBrandKitProduct);
    return app;
};

const insertProduct = async () => {
    const now = new Date('2024-01-01T00:00:00.000Z');
    await db.mongoClient().db().collection(config.db.collections.products).insertOne({
        id: 'prod-1',
        workspaceId: 'workspace-1',
        name: 'Test Product',
        description: null,
        price: null,
        url: null,
        promoteInNextCampaign: false,
        sortOrder: 0,
        createdAt: now,
        updatedAt: now
    });
};

describe('DELETE /brand-kit/products/:productId', () => {
    it('returns 204 and removes the product from the collection', async () => {
        await insertProduct();
        const app = createApp();

        const res = await request(app).delete('/brand-kit/products/prod-1');

        expect(res.status).toBe(204);

        const remaining = await db
            .mongoClient()
            .db()
            .collection(config.db.collections.products)
            .findOne({ id: 'prod-1', workspaceId: 'workspace-1' });

        expect(remaining).toBeNull();
    });

    it('returns 404 when the productId does not exist', async () => {
        const app = createApp();

        const res = await request(app).delete('/brand-kit/products/non-existent-id');

        expect(res.status).toBe(404);
        expect(res.body.error.code).toBe('NOT_FOUND');
    });
});
