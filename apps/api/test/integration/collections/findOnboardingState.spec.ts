import { createInMemoryDatabase, config, dropCollections } from '../db.js';
import type { Database, OnboardingStateDocument } from '../../../src/types.js';
import { findOnboardingStateFactory } from '../../../src/collections/findOnboardingState.js';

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

describe('findOnboardingState', () => {
    it('returns null when no onboarding state exists for the given workspace', async () => {
        const findOnboardingState = findOnboardingStateFactory(createDependencies());

        const result = await findOnboardingState('unknown-workspace-id');

        expect(result).toBeNull();
    });

    it('returns the onboarding state document for the given workspace', async () => {
        const { mongoClient } = database;
        const now = new Date('2024-01-01T00:00:00.000Z');
        const onboarding: Omit<OnboardingStateDocument, '_id'> = {
            id: 'ob-1',
            workspaceId: 'ws-1',
            currentStep: 1,
            completedSteps: [],
            partialAnswers: {},
            completedAt: null,
            createdAt: now,
            updatedAt: now
        };

        await mongoClient()
            .db()
            .collection<OnboardingStateDocument>(config.db.collections.onboardingStates)
            .insertOne(onboarding);

        const findOnboardingState = findOnboardingStateFactory(createDependencies());
        const result = await findOnboardingState('ws-1');

        expect(result).toEqual(
            expect.objectContaining({
                id: 'ob-1',
                workspaceId: 'ws-1',
                currentStep: 1,
                completedSteps: [],
                completedAt: null
            })
        );
    });
});
