import request from 'supertest';
import express from 'express';
import type { Request } from 'express';
import { jest } from '@jest/globals';
import { createInMemoryDatabase, config, dropCollections } from '../db.js';
import type { Database, Logger } from '../../../src/types.js';
import { bootstrapWorkspaceForUserFactory } from '../../../src/lib/bootstrapWorkspaceForUser.js';
import { findWorkspaceByOwnerIdFactory } from '../../../src/collections/findWorkspaceByOwnerId.js';
import { findOnboardingStateFactory } from '../../../src/collections/findOnboardingState.js';

const mockGetSession = jest.fn<() => Promise<{ user: Record<string, unknown> } | null>>();

jest.unstable_mockModule('../../../src/auth.js', () => ({
    getAuth: () => ({ api: { getSession: mockGetSession } }),
    initAuth: jest.fn()
}));

const { getMeFactory } = await import('../../../src/routes/getMe.js');

const FIXED_DATE = new Date('2024-01-01T00:00:00.000Z');
const USER_ID = 'user-1';

const SESSION = {
    user: {
        id: USER_ID,
        email: 'test@example.com',
        emailVerified: true,
        name: 'Test User',
        image: null,
        locale: 'en',
        timezone: 'UTC',
        createdAt: FIXED_DATE,
        updatedAt: FIXED_DATE
    }
};

let database: Database;

beforeAll(async () => {
    database = await createInMemoryDatabase();
});

afterEach(async () => {
    await dropCollections(database);
    mockGetSession.mockReset();
});

afterAll(async () => {
    await database.disconnect();
});

const createApp = () => {
    const getCurrentDate = () => FIXED_DATE;
    const mockLogger = {
        info: jest.fn(),
        warn: jest.fn(),
        error: jest.fn(),
        debug: jest.fn()
    } as unknown as Logger;
    const mockSendWelcomeEmail = jest.fn<() => Promise<void>>().mockResolvedValue(undefined);

    const bootstrapWorkspaceForUser = bootstrapWorkspaceForUserFactory({
        mongoClient: database.mongoClient,
        config,
        logger: mockLogger,
        getCurrentDate,
        sendWelcomeEmail: mockSendWelcomeEmail
    });

    const findWorkspaceByOwnerId = findWorkspaceByOwnerIdFactory({ mongoClient: database.mongoClient, config });
    const findOnboardingState = findOnboardingStateFactory({ mongoClient: database.mongoClient, config });

    const getMe = getMeFactory({
        mongoClient: database.mongoClient,
        config,
        getCurrentDate,
        findWorkspaceByOwnerId,
        findOnboardingState,
        bootstrapWorkspaceForUser
    });

    const app = express();
    app.use(express.json());
    app.use((req: Request, _res, next) => {
        (req as Request & { userId: string }).userId = USER_ID;
        next();
    });
    app.get('/me', getMe);
    return app;
};

describe('GET /me', () => {
    it('bootstraps workspace and onboarding for a new user and returns MeResponse', async () => {
        mockGetSession.mockResolvedValue(SESSION);
        const app = createApp();

        const res = await request(app).get('/me').set('Authorization', 'Bearer token');

        expect(res.status).toBe(200);
        expect(res.body.user.id).toBe(USER_ID);
        expect(res.body.user.email).toBe('test@example.com');
        expect(res.body.workspace).toMatchObject({ ownerId: USER_ID });
        expect(res.body.onboarding).toMatchObject({ currentStep: 1, completedSteps: [] });
    });

    it('does not create a duplicate workspace when user is already bootstrapped', async () => {
        mockGetSession.mockResolvedValue(SESSION);
        const app = createApp();

        await request(app).get('/me').set('Authorization', 'Bearer token');
        const res = await request(app).get('/me').set('Authorization', 'Bearer token');

        expect(res.status).toBe(200);

        const count = await database
            .mongoClient()
            .db()
            .collection(config.db.collections.workspaces)
            .countDocuments({ ownerId: USER_ID });
        expect(count).toBe(1);
    });

    it('updates workspace.updatedAt on each call', async () => {
        mockGetSession.mockResolvedValue(SESSION);
        const app = createApp();

        await request(app).get('/me').set('Authorization', 'Bearer token');

        const workspace = await database
            .mongoClient()
            .db()
            .collection(config.db.collections.workspaces)
            .findOne({ ownerId: USER_ID });

        expect(workspace?.updatedAt).toEqual(FIXED_DATE);
    });

    it('returns 500 BOOTSTRAP_FAILED when workspace is missing after bootstrap', async () => {
        mockGetSession.mockResolvedValue(SESSION);

        const getMe = getMeFactory({
            mongoClient: database.mongoClient,
            config,
            getCurrentDate: () => FIXED_DATE,
            findWorkspaceByOwnerId: findWorkspaceByOwnerIdFactory({ mongoClient: database.mongoClient, config }),
            findOnboardingState: findOnboardingStateFactory({ mongoClient: database.mongoClient, config }),
            bootstrapWorkspaceForUser: async () => {}
        });

        const app = express();
        app.use(express.json());
        app.use((req: Request, _res, next) => {
            (req as Request & { userId: string }).userId = USER_ID;
            next();
        });
        app.get('/me', getMe);

        const res = await request(app).get('/me').set('Authorization', 'Bearer token');

        expect(res.status).toBe(500);
        expect(res.body.error.code).toBe('BOOTSTRAP_FAILED');
    });
});
