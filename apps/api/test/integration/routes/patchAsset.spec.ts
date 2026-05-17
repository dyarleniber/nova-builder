import request from 'supertest';
import express from 'express';
import type { Request } from 'express';
import { createInMemoryDatabase, config, dropCollections } from '../db.js';
import type { Database, AssetDocument } from '../../../src/types.js';
import { updateAssetFactory } from '../../../src/collections/updateAsset.js';
import { patchAssetFactory } from '../../../src/routes/patchAsset.js';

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

const getCurrentDate = () => new Date('2024-06-01T00:00:00.000Z');

const createApp = () => {
    const updateAsset = updateAssetFactory({ mongoClient: db.mongoClient, config, getCurrentDate });
    const patchAsset = patchAssetFactory({ updateAsset });

    const app = express();
    app.use(express.json());
    app.use((req: Request, _res, next) => {
        (req as Request & { workspaceId: string }).workspaceId = 'workspace-1';
        next();
    });
    app.patch('/assets/:assetId', patchAsset);
    return app;
};

const insertAsset = async () => {
    const now = new Date('2024-01-01T00:00:00.000Z');
    await db
        .mongoClient()
        .db()
        .collection(config.db.collections.assets)
        .insertOne({
            id: 'asset-1',
            workspaceId: 'workspace-1',
            filename: 'logo.png',
            mimeType: 'image/png',
            sizeBytes: 1024,
            r2Key: 'ws-1/logo.png',
            publicUrl: null,
            category: 'logo',
            tags: [],
            status: 'ready',
            classifiedAt: null,
            createdAt: now,
            updatedAt: now
        } satisfies Omit<AssetDocument, '_id'>);
};

describe('PATCH /assets/:assetId', () => {
    it('returns 404 when asset does not exist', async () => {
        const res = await request(createApp()).patch('/assets/non-existent').send({ category: 'product' });

        expect(res.status).toBe(404);
        expect(res.body.error.code).toBe('NOT_FOUND');
    });

    it('returns 200 with updated asset when category is changed', async () => {
        await insertAsset();

        const res = await request(createApp()).patch('/assets/asset-1').send({ category: 'product' });

        expect(res.status).toBe(200);
        expect(res.body.category).toBe('product');
        expect(res.body.id).toBe('asset-1');
    });

    it('returns 200 with updated tags', async () => {
        await insertAsset();

        const res = await request(createApp())
            .patch('/assets/asset-1')
            .send({ tags: ['summer', 'sale'] });

        expect(res.status).toBe(200);
        expect(res.body.tags).toEqual(['summer', 'sale']);
    });

    it('returns 400 VALIDATION_ERROR when category is invalid', async () => {
        await insertAsset();

        const res = await request(createApp()).patch('/assets/asset-1').send({ category: 'invalid-category' });

        expect(res.status).toBe(400);
        expect(res.body.error.code).toBe('VALIDATION_ERROR');
    });
});
