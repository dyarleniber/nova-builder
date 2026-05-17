import { createInMemoryDatabase, config, dropCollections } from '../db.js';
import type { Database, ProductDocument } from '../../../src/types.js';
import { findProductsFactory } from '../../../src/collections/findProducts.js';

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

describe('findProducts', () => {
    it('returns an empty array when no products exist for the workspace', async () => {
        const findProducts = findProductsFactory(createDependencies());

        const result = await findProducts('unknown-workspace-id');

        expect(result).toEqual([]);
    });

    it('returns all products for the given workspace sorted by sortOrder ascending', async () => {
        const { mongoClient } = database;
        const now = new Date('2024-01-01T00:00:00.000Z');
        const productA: Omit<ProductDocument, '_id'> = {
            id: 'prod-1',
            workspaceId: 'ws-1',
            name: 'Product One',
            description: null,
            price: null,
            url: null,
            promoteInNextCampaign: false,
            sortOrder: 1,
            createdAt: now,
            updatedAt: now
        };
        const productB: Omit<ProductDocument, '_id'> = {
            id: 'prod-2',
            workspaceId: 'ws-1',
            name: 'Product Two',
            description: null,
            price: null,
            url: null,
            promoteInNextCampaign: false,
            sortOrder: 0,
            createdAt: now,
            updatedAt: now
        };

        await mongoClient()
            .db()
            .collection<ProductDocument>(config.db.collections.products)
            .insertMany([productA, productB]);

        const findProducts = findProductsFactory(createDependencies());
        const result = await findProducts('ws-1');

        expect(result).toHaveLength(2);
        expect(result[0].id).toBe('prod-2');
        expect(result[0].sortOrder).toBe(0);
        expect(result[1].id).toBe('prod-1');
        expect(result[1].sortOrder).toBe(1);
    });

    it('returns only products for the matching workspace', async () => {
        const { mongoClient } = database;
        const now = new Date('2024-01-01T00:00:00.000Z');
        const ownProduct: Omit<ProductDocument, '_id'> = {
            id: 'prod-own',
            workspaceId: 'ws-1',
            name: 'My Product',
            description: null,
            price: null,
            url: null,
            promoteInNextCampaign: false,
            sortOrder: 0,
            createdAt: now,
            updatedAt: now
        };
        const otherProduct: Omit<ProductDocument, '_id'> = {
            id: 'prod-other',
            workspaceId: 'ws-other',
            name: 'Other Product',
            description: null,
            price: null,
            url: null,
            promoteInNextCampaign: false,
            sortOrder: 0,
            createdAt: now,
            updatedAt: now
        };

        await mongoClient()
            .db()
            .collection<ProductDocument>(config.db.collections.products)
            .insertMany([ownProduct, otherProduct]);

        const findProducts = findProductsFactory(createDependencies());
        const result = await findProducts('ws-1');

        expect(result).toHaveLength(1);
        expect(result[0].id).toBe('prod-own');
    });
});
