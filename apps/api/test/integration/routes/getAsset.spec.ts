import request from 'supertest';
import express from 'express';
import type { Request } from 'express';
import { createInMemoryDatabase, config, dropCollections } from '../db.js';
import type { Database, AssetDocument } from '../../../src/types.js';
import { findAssetFactory } from '../../../src/collections/findAsset.js';
import { getAssetFactory } from '../../../src/routes/getAsset.js';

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
    const findAsset = findAssetFactory({ mongoClient: db.mongoClient, config });
    const getAsset = getAssetFactory({ findAsset });

    const app = express();
    app.use(express.json());
    app.use((req: Request, _res, next) => {
        (req as Request & { workspaceId: string }).workspaceId = 'workspace-1';
        next();
    });
    app.get('/assets/:assetId', getAsset);
    return app;
};

const makeAsset = (): Omit<AssetDocument, '_id'> => {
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
        tags: [],
        status: 'ready',
        classifiedAt: null,
        createdAt: now,
        updatedAt: now
    };
};

describe('GET /assets/:assetId', () => {
    it('returns 404 when asset does not exist', async () => {
        const res = await request(createApp()).get('/assets/non-existent');

        expect(res.status).toBe(404);
        expect(res.body.error.code).toBe('NOT_FOUND');
    });

    it('returns 200 with the asset when found', async () => {
        await db.mongoClient().db().collection(config.db.collections.assets).insertOne(makeAsset());

        const res = await request(createApp()).get('/assets/asset-1');

        expect(res.status).toBe(200);
        expect(res.body.id).toBe('asset-1');
        expect(res.body.filename).toBe('logo.png');
    });

    it('returns 404 for a deleted asset', async () => {
        await db
            .mongoClient()
            .db()
            .collection(config.db.collections.assets)
            .insertOne({ ...makeAsset(), status: 'deleted' });

        const res = await request(createApp()).get('/assets/asset-1');

        expect(res.status).toBe(404);
    });
});
