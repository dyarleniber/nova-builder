import request from 'supertest';
import express from 'express';
import type { Request } from 'express';
import { jest } from '@jest/globals';
import { createInMemoryDatabase, config, dropCollections } from '../db.js';
import type { Database } from '../db.js';
import { postAssetConfirmFactory } from '../../../src/routes/postAssetConfirm.js';
import type { R2Storage } from '../../../src/infrastructure/storage/r2Storage.js';
import type { ClassificationQueue } from '../../../src/infrastructure/queues/classificationQueue.js';

const mockR2Storage = {
    getPublicUrl: (key: string) => `https://pub.example.com/${key}`,
    getSignedUploadUrl: jest.fn(),
    getSignedDownloadUrl: jest.fn(),
    putObject: jest.fn(),
    deleteObject: jest.fn()
} as unknown as R2Storage;

const mockQueueAdd = jest.fn<() => Promise<{ id: string }>>().mockResolvedValue({ id: 'job-1' });
const mockClassificationQueue = { add: mockQueueAdd } as unknown as ClassificationQueue;

let db: Database;

beforeAll(async () => {
    db = await createInMemoryDatabase();
});

afterEach(async () => {
    await dropCollections(db);
    mockQueueAdd.mockClear();
});

afterAll(async () => {
    await db.disconnect();
});

const getCurrentDate = () => new Date('2024-01-01T00:00:00.000Z');

const createApp = () => {
    const postAssetConfirm = postAssetConfirmFactory({
        mongoClient: db.mongoClient,
        config,
        getCurrentDate,
        r2Storage: mockR2Storage,
        classificationQueue: mockClassificationQueue
    });

    const app = express();
    app.use(express.json());
    app.use((req: Request, _res, next) => {
        (req as Request & { userId: string; workspaceId: string }).userId = 'user-1';
        (req as Request & { userId: string; workspaceId: string }).workspaceId = 'workspace-1';
        next();
    });
    app.post('/assets/:assetId/confirm', postAssetConfirm);
    return app;
};

const insertPendingAsset = async () => {
    const now = new Date('2024-01-01T00:00:00.000Z');
    await db.mongoClient().db().collection(config.db.collections.assets).insertOne({
        id: 'asset-1',
        workspaceId: 'workspace-1',
        filename: 'photo.jpg',
        mimeType: 'image/jpeg',
        sizeBytes: 102400,
        r2Key: 'workspaces/workspace-1/assets/asset-1.jpg',
        publicUrl: null,
        category: 'product',
        tags: [],
        status: 'pending',
        classifiedAt: null,
        createdAt: now,
        updatedAt: now
    });
};

describe('POST /assets/:assetId/confirm', () => {
    it('returns 200 with the updated asset with status ready and publicUrl set', async () => {
        await insertPendingAsset();
        const app = createApp();

        const res = await request(app).post('/assets/asset-1/confirm').send({});

        expect(res.status).toBe(200);
        expect(res.body.status).toBe('ready');
        expect(res.body.publicUrl).toBe('https://pub.example.com/workspaces/workspace-1/assets/asset-1.jpg');
    });

    it('verifies the asset in the DB has status ready and publicUrl set', async () => {
        await insertPendingAsset();
        const app = createApp();

        await request(app).post('/assets/asset-1/confirm').send({});

        const asset = await db
            .mongoClient()
            .db()
            .collection(config.db.collections.assets)
            .findOne({ id: 'asset-1', workspaceId: 'workspace-1' });

        expect(asset).not.toBeNull();
        expect(asset!.status).toBe('ready');
        expect(asset!.publicUrl).toBe('https://pub.example.com/workspaces/workspace-1/assets/asset-1.jpg');
    });

    it('enqueues a classification job with the correct assetId and workspaceId', async () => {
        await insertPendingAsset();
        const app = createApp();

        await request(app).post('/assets/asset-1/confirm').send({});

        expect(mockQueueAdd).toHaveBeenCalledTimes(1);
        const call = mockQueueAdd.mock.calls[0];
        expect(call[0]).toBe('classify');
        expect((call[1] as { assetId: string; workspaceId: string }).assetId).toBe('asset-1');
        expect((call[1] as { assetId: string; workspaceId: string }).workspaceId).toBe('workspace-1');
    });

    it('returns 404 when the assetId does not exist', async () => {
        const app = createApp();

        const res = await request(app).post('/assets/non-existent-id/confirm').send({});

        expect(res.status).toBe(404);
        expect(res.body.error.code).toBe('NOT_FOUND');
    });
});
