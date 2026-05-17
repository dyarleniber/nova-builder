import { createInMemoryDatabase, config, dropCollections } from '../db.js';
import type { Database, AssetDocument } from '../../../src/types.js';
import { updateAssetFactory } from '../../../src/collections/updateAsset.js';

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

const getCurrentDate = () => new Date('2024-06-01T00:00:00.000Z');

const createDependencies = () => ({
    mongoClient: database.mongoClient,
    config,
    getCurrentDate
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

describe('updateAsset', () => {
    it('returns null when the asset does not exist', async () => {
        const updateAsset = updateAssetFactory(createDependencies());
        const result = await updateAsset('ws-1', 'non-existent-id', { category: 'product' });
        expect(result).toBeNull();
    });

    it('updates category and tags and returns the updated document', async () => {
        await database.mongoClient().db().collection(config.db.collections.assets).insertOne(makeAsset());
        const updateAsset = updateAssetFactory(createDependencies());

        const result = await updateAsset('ws-1', 'asset-1', { category: 'product', tags: ['sale', 'summer'] });

        expect(result?.category).toBe('product');
        expect(result?.tags).toEqual(['sale', 'summer']);
        expect(result?.updatedAt).toEqual(new Date('2024-06-01T00:00:00.000Z'));
    });

    it('does not update a deleted asset', async () => {
        await database
            .mongoClient()
            .db()
            .collection(config.db.collections.assets)
            .insertOne(makeAsset({ status: 'deleted' }));
        const updateAsset = updateAssetFactory(createDependencies());

        const result = await updateAsset('ws-1', 'asset-1', { category: 'product' });

        expect(result).toBeNull();
    });

    it('does not update an asset belonging to a different workspace', async () => {
        await database.mongoClient().db().collection(config.db.collections.assets).insertOne(makeAsset());
        const updateAsset = updateAssetFactory(createDependencies());

        const result = await updateAsset('other-workspace', 'asset-1', { category: 'product' });

        expect(result).toBeNull();
    });
});
