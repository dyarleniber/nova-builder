import { createInMemoryDatabase, config, dropCollections } from '../db.js';
import type { Database, AssetDocument } from '../../../src/types.js';
import { findAssetsFactory } from '../../../src/collections/findAssets.js';

let database: Database;

beforeAll(async () => {
    database = await createInMemoryDatabase();
});

afterEach(async () => {
    await dropCollections(database);
});

afterAll(async () => {
    await database.disconnect();
});

const createDependencies = () => ({
    mongoClient: database.mongoClient,
    config
});

describe('findAssets', () => {
    it('returns an empty array when no assets exist', async () => {
        const findAssets = findAssetsFactory(createDependencies());

        const result = await findAssets('unknown-workspace-id');

        expect(result).toEqual([]);
    });

    it('returns only ready and pending assets, not deleted ones', async () => {
        const { mongoClient } = database;
        const now = new Date('2024-01-01T00:00:00.000Z');
        const readyAsset: Omit<AssetDocument, '_id'> = {
            id: 'asset-ready',
            workspaceId: 'ws-1',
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
        const pendingAsset: Omit<AssetDocument, '_id'> = {
            id: 'asset-pending',
            workspaceId: 'ws-1',
            filename: 'banner.png',
            mimeType: 'image/png',
            sizeBytes: 1024,
            r2Key: 'ws-1/banner.png',
            publicUrl: null,
            category: 'logo',
            tags: [],
            status: 'pending',
            classifiedAt: null,
            createdAt: now,
            updatedAt: now
        };
        const deletedAsset: Omit<AssetDocument, '_id'> = {
            id: 'asset-deleted',
            workspaceId: 'ws-1',
            filename: 'old.png',
            mimeType: 'image/png',
            sizeBytes: 1024,
            r2Key: 'ws-1/old.png',
            publicUrl: null,
            category: 'logo',
            tags: [],
            status: 'deleted',
            classifiedAt: null,
            createdAt: now,
            updatedAt: now
        };

        await mongoClient()
            .db()
            .collection<AssetDocument>(config.db.collections.assets)
            .insertMany([readyAsset, pendingAsset, deletedAsset]);

        const findAssets = findAssetsFactory(createDependencies());
        const result = await findAssets('ws-1');

        expect(result).toHaveLength(2);
        expect(result.map((a) => a.id)).toContain('asset-ready');
        expect(result.map((a) => a.id)).toContain('asset-pending');
        expect(result.map((a) => a.id)).not.toContain('asset-deleted');
    });

    it('filters assets by category', async () => {
        const { mongoClient } = database;
        const now = new Date('2024-01-01T00:00:00.000Z');
        await mongoClient()
            .db()
            .collection<AssetDocument>(config.db.collections.assets)
            .insertMany([
                {
                    id: 'asset-logo',
                    workspaceId: 'ws-1',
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
                },
                {
                    id: 'asset-product',
                    workspaceId: 'ws-1',
                    filename: 'product.png',
                    mimeType: 'image/png',
                    sizeBytes: 1024,
                    r2Key: 'ws-1/product.png',
                    publicUrl: null,
                    category: 'product',
                    tags: [],
                    status: 'ready',
                    classifiedAt: null,
                    createdAt: now,
                    updatedAt: now
                }
            ]);

        const findAssets = findAssetsFactory(createDependencies());
        const result = await findAssets('ws-1', { filter: { category: 'product' } });

        expect(result).toHaveLength(1);
        expect(result[0].id).toBe('asset-product');
    });

    it('filters assets by tag', async () => {
        const { mongoClient } = database;
        const now = new Date('2024-01-01T00:00:00.000Z');
        await mongoClient()
            .db()
            .collection<AssetDocument>(config.db.collections.assets)
            .insertMany([
                {
                    id: 'asset-branded',
                    workspaceId: 'ws-1',
                    filename: 'branded.png',
                    mimeType: 'image/png',
                    sizeBytes: 1024,
                    r2Key: 'ws-1/branded.png',
                    publicUrl: null,
                    category: 'logo',
                    tags: ['brand'],
                    status: 'ready',
                    classifiedAt: null,
                    createdAt: now,
                    updatedAt: now
                },
                {
                    id: 'asset-untagged',
                    workspaceId: 'ws-1',
                    filename: 'plain.png',
                    mimeType: 'image/png',
                    sizeBytes: 1024,
                    r2Key: 'ws-1/plain.png',
                    publicUrl: null,
                    category: 'logo',
                    tags: [],
                    status: 'ready',
                    classifiedAt: null,
                    createdAt: now,
                    updatedAt: now
                }
            ]);

        const findAssets = findAssetsFactory(createDependencies());
        const result = await findAssets('ws-1', { filter: { tag: 'brand' } });

        expect(result).toHaveLength(1);
        expect(result[0].id).toBe('asset-branded');
    });

    it('returns assets sorted by createdAt descending (newest first)', async () => {
        const { mongoClient } = database;
        const older = new Date('2024-01-01T00:00:00.000Z');
        const newer = new Date('2024-06-01T00:00:00.000Z');
        const olderAsset: Omit<AssetDocument, '_id'> = {
            id: 'asset-older',
            workspaceId: 'ws-1',
            filename: 'old.png',
            mimeType: 'image/png',
            sizeBytes: 1024,
            r2Key: 'ws-1/old.png',
            publicUrl: null,
            category: 'logo',
            tags: [],
            status: 'ready',
            classifiedAt: null,
            createdAt: older,
            updatedAt: older
        };
        const newerAsset: Omit<AssetDocument, '_id'> = {
            id: 'asset-newer',
            workspaceId: 'ws-1',
            filename: 'new.png',
            mimeType: 'image/png',
            sizeBytes: 1024,
            r2Key: 'ws-1/new.png',
            publicUrl: null,
            category: 'logo',
            tags: [],
            status: 'ready',
            classifiedAt: null,
            createdAt: newer,
            updatedAt: newer
        };

        await mongoClient()
            .db()
            .collection<AssetDocument>(config.db.collections.assets)
            .insertMany([olderAsset, newerAsset]);

        const findAssets = findAssetsFactory(createDependencies());
        const result = await findAssets('ws-1');

        expect(result).toHaveLength(2);
        expect(result[0].id).toBe('asset-newer');
        expect(result[1].id).toBe('asset-older');
    });
});
