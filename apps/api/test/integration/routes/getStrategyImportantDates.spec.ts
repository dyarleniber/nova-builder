import request from 'supertest';
import express from 'express';
import type { Request } from 'express';
import { createInMemoryDatabase, config, dropCollections } from '../db.js';
import type { Database } from '../db.js';
import { getStrategyImportantDatesFactory } from '../../../src/routes/getStrategyImportantDates.js';
import { findStrategyFactory } from '../../../src/collections/findStrategy.js';

let db: Database;

beforeAll(async () => {
    db = await createInMemoryDatabase();
});

afterEach(async () => {
    await dropCollections(db);
});

afterAll(async () => {
    await db.disconnect();
});

const createApp = () => {
    const findStrategy = findStrategyFactory({ mongoClient: db.mongoClient, config });
    const getStrategyImportantDates = getStrategyImportantDatesFactory({ findStrategy });

    const app = express();
    app.use(express.json());
    app.use((req: Request, _res, next) => {
        (req as Request & { workspaceId: string }).workspaceId = 'workspace-1';
        next();
    });
    app.get('/strategy/important-dates', getStrategyImportantDates);
    return app;
};

describe('GET /strategy/important-dates', () => {
    it('returns empty array when no strategy exists', async () => {
        const res = await request(createApp()).get('/strategy/important-dates');
        expect(res.status).toBe(200);
        expect(res.body).toEqual([]);
    });

    it('returns the importantDates array from the strategy', async () => {
        const date = { id: 'date-1', label: 'Summer sale', date: '2024-07-15', type: 'promote' };
        await db
            .mongoClient()
            .db()
            .collection(config.db.collections.strategies)
            .insertOne({
                id: 'strategy-1',
                workspaceId: 'workspace-1',
                goals: [],
                cadence: null,
                platforms: [],
                pillars: [],
                importantDates: [date],
                targetAudience: null,
                createdAt: new Date(),
                updatedAt: new Date()
            });

        const res = await request(createApp()).get('/strategy/important-dates');
        expect(res.status).toBe(200);
        expect(res.body).toHaveLength(1);
        expect(res.body[0].id).toBe('date-1');
        expect(res.body[0].label).toBe('Summer sale');
    });

    it('does not return dates from another workspace', async () => {
        await db
            .mongoClient()
            .db()
            .collection(config.db.collections.strategies)
            .insertOne({
                id: 'strategy-other',
                workspaceId: 'workspace-other',
                goals: [],
                cadence: null,
                platforms: [],
                pillars: [],
                importantDates: [{ id: 'date-other', label: 'Other', date: '2024-01-01', type: 'remind' }],
                targetAudience: null,
                createdAt: new Date(),
                updatedAt: new Date()
            });

        const res = await request(createApp()).get('/strategy/important-dates');
        expect(res.status).toBe(200);
        expect(res.body).toEqual([]);
    });
});
