import request from 'supertest';
import express from 'express';
import type { Request } from 'express';
import { createInMemoryDatabase, config, dropCollections } from '../db.js';
import type { Database, AssetDocument } from '../../../src/types.js';
import { removeAssetFactory } from '../../../src/collections/removeAsset.js';
import { deleteAssetFactory } from '../../../src/routes/deleteAsset.js';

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
    const removeAsset = removeAssetFactory({ mongoClient: db.mongoClient, config, getCurrentDate });
    const deleteAsset = deleteAssetFactory({ removeAsset });

    const app = express();
    app.use(express.json());
    app.use((req: Request, _res, next) => {
        (req as Request & { workspaceId: string }).workspaceId = 'workspace-1';
        next();
    });
    app.delete('/assets/:assetId', deleteAsset);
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

describe('DELETE /assets/:assetId', () => {
    it('returns 404 when asset does not exist', async () => {
        const res = await request(createApp()).delete('/assets/non-existent');

        expect(res.status).toBe(404);
        expect(res.body.error.code).toBe('NOT_FOUND');
    });

    it('returns 204 and soft-deletes the asset', async () => {
        await insertAsset();

        const res = await request(createApp()).delete('/assets/asset-1');

        expect(res.status).toBe(204);

        const doc = await db
            .mongoClient()
            .db()
            .collection<AssetDocument>(config.db.collections.assets)
            .findOne({ id: 'asset-1' });
        expect(doc?.status).toBe('deleted');
    });

    it('returns 404 when asset is already soft-deleted', async () => {
        await insertAsset();
        await db
            .mongoClient()
            .db()
            .collection(config.db.collections.assets)
            .updateOne({ id: 'asset-1' }, { $set: { status: 'deleted' } });

        const res = await request(createApp()).delete('/assets/asset-1');

        expect(res.status).toBe(404);
    });
});
