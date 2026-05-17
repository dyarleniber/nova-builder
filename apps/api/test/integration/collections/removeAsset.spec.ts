import { createInMemoryDatabase, config, dropCollections } from '../db.js';
import type { Database, AssetDocument } from '../../../src/types.js';
import { removeAssetFactory } from '../../../src/collections/removeAsset.js';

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

describe('removeAsset', () => {
    it('returns false when the asset does not exist', async () => {
        const removeAsset = removeAssetFactory(createDependencies());
        const result = await removeAsset('ws-1', 'non-existent-id');
        expect(result).toBe(false);
    });

    it('soft-deletes the asset and returns true', async () => {
        await database.mongoClient().db().collection(config.db.collections.assets).insertOne(makeAsset());
        const removeAsset = removeAssetFactory(createDependencies());

        const result = await removeAsset('ws-1', 'asset-1');

        expect(result).toBe(true);

        const doc = await database
            .mongoClient()
            .db()
            .collection<AssetDocument>(config.db.collections.assets)
            .findOne({ id: 'asset-1' });
        expect(doc?.status).toBe('deleted');
        expect(doc?.updatedAt).toEqual(new Date('2024-06-01T00:00:00.000Z'));
    });

    it('returns false when asset is already deleted', async () => {
        await database
            .mongoClient()
            .db()
            .collection(config.db.collections.assets)
            .insertOne(makeAsset({ status: 'deleted' }));
        const removeAsset = removeAssetFactory(createDependencies());

        const result = await removeAsset('ws-1', 'asset-1');

        expect(result).toBe(false);
    });

    it('returns false when asset belongs to a different workspace', async () => {
        await database.mongoClient().db().collection(config.db.collections.assets).insertOne(makeAsset());
        const removeAsset = removeAssetFactory(createDependencies());

        const result = await removeAsset('other-workspace', 'asset-1');

        expect(result).toBe(false);
    });
});
