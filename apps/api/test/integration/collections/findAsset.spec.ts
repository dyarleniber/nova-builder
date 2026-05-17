import { createInMemoryDatabase, config, dropCollections } from '../db.js';
import type { Database, AssetDocument } from '../../../src/types.js';
import { findAssetFactory } from '../../../src/collections/findAsset.js';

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

const makeAsset = (overrides: Partial<AssetDocument> = {}): Omit<AssetDocument, '_id'> => {
    const now = new Date('2024-01-01T00:00:00.000Z');
    return {
        id: 'asset-1',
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
        updatedAt: now,
        ...overrides
    };
};

describe('findAsset', () => {
    it('returns null when asset does not exist', async () => {
        const findAsset = findAssetFactory(createDependencies());
        const result = await findAsset('ws-1', 'non-existent-id');
        expect(result).toBeNull();
    });

    it('returns the asset when it exists and is not deleted', async () => {
        await database.mongoClient().db().collection(config.db.collections.assets).insertOne(makeAsset());
        const findAsset = findAssetFactory(createDependencies());

        const result = await findAsset('ws-1', 'asset-1');

        expect(result).not.toBeNull();
        expect(result?.id).toBe('asset-1');
        expect(result?.workspaceId).toBe('ws-1');
    });

    it('returns null for a deleted asset', async () => {
        await database
            .mongoClient()
            .db()
            .collection(config.db.collections.assets)
            .insertOne(makeAsset({ status: 'deleted' }));
        const findAsset = findAssetFactory(createDependencies());

        const result = await findAsset('ws-1', 'asset-1');

        expect(result).toBeNull();
    });

    it('returns null when the assetId belongs to a different workspace', async () => {
        await database.mongoClient().db().collection(config.db.collections.assets).insertOne(makeAsset());
        const findAsset = findAssetFactory(createDependencies());

        const result = await findAsset('other-workspace', 'asset-1');

        expect(result).toBeNull();
    });
});
