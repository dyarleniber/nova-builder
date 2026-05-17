import { jest } from '@jest/globals';
import { createInMemoryDatabase, config, dropCollections } from '../../integration/db.js';
import type { Database } from '../../../src/types.js';
import { bootstrapWorkspaceForUserFactory } from '../../../src/lib/bootstrapWorkspaceForUser.js';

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

const createDependencies = () => {
    const sendWelcomeEmail = jest.fn().mockResolvedValue(undefined);
    return {
        mongoClient: database.mongoClient,
        config,
        logger: {
            info: jest.fn(),
            warn: jest.fn(),
            error: jest.fn(),
            debug: jest.fn()
        } as unknown as import('../../../src/types.js').Logger,
        getCurrentDate: () => new Date('2024-01-01T00:00:00.000Z'),
        sendWelcomeEmail
    };
};

describe('bootstrapWorkspaceForUser', () => {
    it('creates a workspace and onboarding state for a new user', async () => {
        const deps = createDependencies();
        const bootstrapWorkspaceForUser = bootstrapWorkspaceForUserFactory(deps);

        await bootstrapWorkspaceForUser('user-1', 'alice@example.com');

        const workspace = await database
            .mongoClient()
            .db()
            .collection(config.db.collections.workspaces)
            .findOne({ ownerId: 'user-1' });

        expect(workspace).toEqual(
            expect.objectContaining({
                ownerId: 'user-1',
                name: "alice's workspace",
                settings: {}
            })
        );

        const onboarding = await database
            .mongoClient()
            .db()
            .collection(config.db.collections.onboardingStates)
            .findOne({ workspaceId: workspace?.id });

        expect(onboarding).toEqual(
            expect.objectContaining({
                currentStep: 1,
                completedSteps: [],
                completedAt: null
            })
        );
    });

    it('sends a welcome email on first bootstrap', async () => {
        const deps = createDependencies();
        const bootstrapWorkspaceForUser = bootstrapWorkspaceForUserFactory(deps);

        await bootstrapWorkspaceForUser('user-2', 'bob@example.com');

        expect(deps.sendWelcomeEmail).toHaveBeenCalledWith({ to: 'bob@example.com' });
    });

    it('is idempotent — does not create a duplicate workspace on second call', async () => {
        const deps = createDependencies();
        const bootstrapWorkspaceForUser = bootstrapWorkspaceForUserFactory(deps);

        await bootstrapWorkspaceForUser('user-3', 'carol@example.com');
        await bootstrapWorkspaceForUser('user-3', 'carol@example.com');

        const count = await database
            .mongoClient()
            .db()
            .collection(config.db.collections.workspaces)
            .countDocuments({ ownerId: 'user-3' });

        expect(count).toBe(1);
        expect(deps.sendWelcomeEmail).toHaveBeenCalledTimes(1);
    });
});
