import { createInMemoryDatabase, config, dropCollections } from '../db.js';
import type { Database, StrategyDocument } from '../../../src/types.js';
import { findStrategyFactory } from '../../../src/collections/findStrategy.js';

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

describe('findStrategy', () => {
    it('returns null when no strategy exists for the workspace', async () => {
        const findStrategy = findStrategyFactory(createDependencies());

        const result = await findStrategy('unknown-workspace-id');

        expect(result).toBeNull();
    });

    it('returns the strategy document for the given workspace', async () => {
        const { mongoClient } = database;
        const now = new Date('2024-01-01T00:00:00.000Z');
        const strategy: Omit<StrategyDocument, '_id'> = {
            id: 'strat-1',
            workspaceId: 'ws-1',
            goals: ['awareness'],
            cadence: 'weekly',
            platforms: ['instagram'],
            pillars: [],
            importantDates: [],
            targetAudience: null,
            createdAt: now,
            updatedAt: now
        };

        await mongoClient().db().collection<StrategyDocument>(config.db.collections.strategies).insertOne(strategy);

        const findStrategy = findStrategyFactory(createDependencies());
        const result = await findStrategy('ws-1');

        expect(result).toEqual(
            expect.objectContaining({
                id: 'strat-1',
                workspaceId: 'ws-1',
                goals: ['awareness'],
                cadence: 'weekly',
                platforms: ['instagram'],
                pillars: [],
                importantDates: [],
                targetAudience: null
            })
        );
    });
});
