import request from 'supertest';
import express from 'express';
import type { Request } from 'express';
import { createInMemoryDatabase, config, dropCollections } from '../db.js';
import type { Database, AssetDocument } from '../../../src/types.js';
import { findAssetsFactory } from '../../../src/collections/findAssets.js';
import { getAssetsFactory } from '../../../src/routes/getAssets.js';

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
    const findAssets = findAssetsFactory({ mongoClient: db.mongoClient, config });
    const getAssets = getAssetsFactory({ findAssets });

    const app = express();
    app.use(express.json());
    app.use((req: Request, _res, next) => {
        (req as Request & { workspaceId: string }).workspaceId = 'workspace-1';
        next();
    });
    app.get('/assets', getAssets);
    return app;
};

const makeAsset = (overrides: Partial<AssetDocument> = {}): Omit<AssetDocument, '_id'> => {
    const now = new Date('2024-01-01T00:00:00.000Z');
    return {
        id: 'asset-1',
        workspaceId: 'workspace-1',
        filename: 'logo.png',
        mimeType: 'image/png',
        sizeBytes: 1024,
        r2Key: 'ws-1/logo.png',
        publicUrl: null,
        category: 'logo',
        tags: ['brand'],
        status: 'ready',
        classifiedAt: null,
        createdAt: now,
        updatedAt: now,
        ...overrides
    };
};

describe('GET /assets', () => {
    it('returns 200 with empty array when no assets exist', async () => {
        const res = await request(createApp()).get('/assets');

        expect(res.status).toBe(200);
        expect(res.body).toEqual([]);
    });

    it('returns all non-deleted assets for the workspace', async () => {
        await db
            .mongoClient()
            .db()
            .collection(config.db.collections.assets)
            .insertMany([makeAsset(), makeAsset({ id: 'asset-2', filename: 'photo.jpg', category: 'product' })]);

        const res = await request(createApp()).get('/assets');

        expect(res.status).toBe(200);
        expect(res.body).toHaveLength(2);
    });

    it('filters by category', async () => {
        await db
            .mongoClient()
            .db()
            .collection(config.db.collections.assets)
            .insertMany([makeAsset(), makeAsset({ id: 'asset-2', category: 'product', tags: [] })]);

        const res = await request(createApp()).get('/assets?category=product');

        expect(res.status).toBe(200);
        expect(res.body).toHaveLength(1);
        expect(res.body[0].id).toBe('asset-2');
    });

    it('filters by tag', async () => {
        await db
            .mongoClient()
            .db()
            .collection(config.db.collections.assets)
            .insertMany([
                makeAsset({ tags: ['brand'] }),
                makeAsset({ id: 'asset-2', tags: ['sale'], category: 'product' })
            ]);

        const res = await request(createApp()).get('/assets?tag=sale');

        expect(res.status).toBe(200);
        expect(res.body).toHaveLength(1);
        expect(res.body[0].id).toBe('asset-2');
    });

    it('does not return deleted assets', async () => {
        await db
            .mongoClient()
            .db()
            .collection(config.db.collections.assets)
            .insertMany([makeAsset(), makeAsset({ id: 'asset-2', status: 'deleted' })]);

        const res = await request(createApp()).get('/assets');

        expect(res.status).toBe(200);
        expect(res.body).toHaveLength(1);
        expect(res.body[0].id).toBe('asset-1');
    });
});
