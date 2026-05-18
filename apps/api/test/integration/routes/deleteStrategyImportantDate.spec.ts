import request from 'supertest';
import express from 'express';
import type { Request } from 'express';
import { createInMemoryDatabase, config, dropCollections } from '../db.js';
import type { Database } from '../db.js';
import { deleteStrategyImportantDateFactory } from '../../../src/routes/deleteStrategyImportantDate.js';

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

const getCurrentDate = () => new Date('2024-01-01T00:00:00.000Z');

const createApp = () => {
    const deleteStrategyImportantDate = deleteStrategyImportantDateFactory({
        mongoClient: db.mongoClient,
        config,
        getCurrentDate
    });

    const app = express();
    app.use(express.json());
    app.use((req: Request, _res, next) => {
        (req as Request & { workspaceId: string }).workspaceId = 'workspace-1';
        next();
    });
    app.delete('/strategy/important-dates/:dateId', deleteStrategyImportantDate);
    return app;
};

const seedStrategy = async (dates: { id: string; label: string; date: string; type: string }[]) => {
    await db.mongoClient().db().collection(config.db.collections.strategies).insertOne({
        id: 'strategy-1',
        workspaceId: 'workspace-1',
        goals: [],
        cadence: null,
        platforms: [],
        pillars: [],
        importantDates: dates,
        targetAudience: null,
        createdAt: new Date(),
        updatedAt: new Date()
    });
};

describe('DELETE /strategy/important-dates/:dateId', () => {
    it('removes the date and returns 204', async () => {
        await seedStrategy([{ id: 'date-1', label: 'Summer sale', date: '2024-07-15', type: 'promote' }]);

        const res = await request(createApp()).delete('/strategy/important-dates/date-1');
        expect(res.status).toBe(204);

        const strategy = await db
            .mongoClient()
            .db()
            .collection(config.db.collections.strategies)
            .findOne({ workspaceId: 'workspace-1' });

        expect(strategy?.importantDates).toHaveLength(0);
    });

    it('returns 404 when strategy does not exist', async () => {
        const res = await request(createApp()).delete('/strategy/important-dates/nonexistent');
        expect(res.status).toBe(404);
    });

    it('only removes the targeted date, leaves others intact', async () => {
        await seedStrategy([
            { id: 'date-1', label: 'First', date: '2024-07-01', type: 'promote' },
            { id: 'date-2', label: 'Second', date: '2024-08-01', type: 'celebrate' }
        ]);

        await request(createApp()).delete('/strategy/important-dates/date-1');

        const strategy = await db
            .mongoClient()
            .db()
            .collection(config.db.collections.strategies)
            .findOne({ workspaceId: 'workspace-1' });

        expect(strategy?.importantDates).toHaveLength(1);
        expect(strategy?.importantDates[0].id).toBe('date-2');
    });
});
