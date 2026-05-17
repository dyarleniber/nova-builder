import request from 'supertest';
import express from 'express';
import type { Request } from 'express';
import { jest } from '@jest/globals';
import { createInMemoryDatabase, config, dropCollections } from '../db.js';
import type { Database } from '../db.js';
import { postAssetUploadUrlFactory } from '../../../src/routes/postAssetUploadUrl.js';
import type { R2Storage } from '../../../src/infrastructure/storage/r2Storage.js';

const mockGetSignedUploadUrl = jest
    .fn<() => Promise<string>>()
    .mockResolvedValue('https://r2.example.com/upload?sig=abc');
const mockR2Storage = {
    getSignedUploadUrl: mockGetSignedUploadUrl,
    getPublicUrl: (key: string) => `https://pub.example.com/${key}`,
    getSignedDownloadUrl: jest.fn(),
    putObject: jest.fn(),
    deleteObject: jest.fn()
} as unknown as R2Storage;

let db: Database;

beforeAll(async () => {
    db = await createInMemoryDatabase();
});

afterEach(async () => {
    await dropCollections(db);
    mockGetSignedUploadUrl.mockClear();
});

afterAll(async () => {
    await db.disconnect();
});

const getCurrentDate = () => new Date('2024-01-01T00:00:00.000Z');

const createApp = () => {
    const postAssetUploadUrl = postAssetUploadUrlFactory({
        mongoClient: db.mongoClient,
        config,
        getCurrentDate,
        r2Storage: mockR2Storage
    });

    const app = express();
    app.use(express.json());
    app.use((req: Request, _res, next) => {
        (req as Request & { userId: string; workspaceId: string }).userId = 'user-1';
        (req as Request & { userId: string; workspaceId: string }).workspaceId = 'workspace-1';
        next();
    });
    app.post('/assets/upload-url', postAssetUploadUrl);
    return app;
};

const validPayload = {
    filename: 'photo.jpg',
    mimeType: 'image/jpeg',
    sizeBytes: 102400,
    category: 'product'
};

describe('POST /assets/upload-url', () => {
    it('returns 200 with assetId, uploadUrl, and r2Key when payload is valid', async () => {
        const app = createApp();

        const res = await request(app).post('/assets/upload-url').send(validPayload);

        expect(res.status).toBe(200);
        expect(res.body.assetId).toBeDefined();
        expect(res.body.uploadUrl).toBe('https://r2.example.com/upload?sig=abc');
        expect(res.body.r2Key).toMatch(/^workspaces\/workspace-1\/assets\/.+\.jpg$/);
    });

    it('inserts an asset document with status pending into the assets collection', async () => {
        const app = createApp();

        const res = await request(app).post('/assets/upload-url').send(validPayload);

        expect(res.status).toBe(200);

        const asset = await db
            .mongoClient()
            .db()
            .collection(config.db.collections.assets)
            .findOne({ id: res.body.assetId });

        expect(asset).not.toBeNull();
        expect(asset!.status).toBe('pending');
        expect(asset!.workspaceId).toBe('workspace-1');
        expect(asset!.filename).toBe('photo.jpg');
    });

    it('returns 400 VALIDATION_ERROR when filename is missing', async () => {
        const app = createApp();

        const res = await request(app)
            .post('/assets/upload-url')
            .send({ mimeType: 'image/jpeg', sizeBytes: 102400, category: 'product' });

        expect(res.status).toBe(400);
        expect(res.body.error.code).toBe('VALIDATION_ERROR');
    });

    it('returns 400 VALIDATION_ERROR when category is not one of the valid enum values', async () => {
        const app = createApp();

        const res = await request(app)
            .post('/assets/upload-url')
            .send({ ...validPayload, category: 'invalid-category' });

        expect(res.status).toBe(400);
        expect(res.body.error.code).toBe('VALIDATION_ERROR');
    });
});
