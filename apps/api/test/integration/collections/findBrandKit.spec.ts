import { createInMemoryDatabase, config, dropCollections } from '../db.js';
import type { Database, BrandKitDocument } from '../../../src/types.js';
import { findBrandKitFactory } from '../../../src/collections/findBrandKit.js';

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

describe('findBrandKit', () => {
    it('returns null when no brand kit exists for the workspace', async () => {
        const findBrandKit = findBrandKitFactory(createDependencies());

        const result = await findBrandKit('unknown-workspace-id');

        expect(result).toBeNull();
    });

    it('returns the brand kit document for the given workspace', async () => {
        const { mongoClient } = database;
        const now = new Date('2024-01-01T00:00:00.000Z');
        const kit: Omit<BrandKitDocument, '_id'> = {
            id: 'bk-1',
            workspaceId: 'ws-1',
            businessName: 'Acme Corp',
            industry: 'Tech',
            description: 'A tech company',
            primaryColor: '#3B82F6',
            secondaryColor: null,
            accentColor: null,
            logoUrl: null,
            fontFamily: null,
            visualStyle: null,
            tone: ['professional', 'friendly'],
            writingStyle: null,
            targetAudience: 'SMBs',
            audienceAge: null,
            audienceLocation: null,
            competitors: [],
            guidelines: null,
            confidence: null,
            createdAt: now,
            updatedAt: now
        };

        await mongoClient().db().collection<BrandKitDocument>(config.db.collections.brandKits).insertOne(kit);

        const findBrandKit = findBrandKitFactory(createDependencies());
        const result = await findBrandKit('ws-1');

        expect(result).toEqual(
            expect.objectContaining({
                id: 'bk-1',
                workspaceId: 'ws-1',
                businessName: 'Acme Corp',
                industry: 'Tech',
                tone: ['professional', 'friendly'],
                targetAudience: 'SMBs'
            })
        );
    });
});
