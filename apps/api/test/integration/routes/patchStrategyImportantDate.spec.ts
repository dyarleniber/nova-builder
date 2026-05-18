import request from 'supertest';
import express from 'express';
import type { Request } from 'express';
import { createInMemoryDatabase, config, dropCollections } from '../db.js';
import type { Database } from '../db.js';
import { patchStrategyImportantDateFactory } from '../../../src/routes/patchStrategyImportantDate.js';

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
    const patchStrategyImportantDate = patchStrategyImportantDateFactory({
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
    app.patch('/strategy/important-dates/:dateId', patchStrategyImportantDate);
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

describe('PATCH /strategy/important-dates/:dateId', () => {
    it('updates the label of an existing date', async () => {
        await seedStrategy([{ id: 'date-1', label: 'Old label', date: '2024-07-15', type: 'promote' }]);

        const res = await request(createApp()).patch('/strategy/important-dates/date-1').send({ label: 'New label' });

        expect(res.status).toBe(200);
        expect(res.body.label).toBe('New label');
        expect(res.body.id).toBe('date-1');
    });

    it('updates the type of an existing date', async () => {
        await seedStrategy([{ id: 'date-1', label: 'Test', date: '2024-07-15', type: 'promote' }]);

        const res = await request(createApp()).patch('/strategy/important-dates/date-1').send({ type: 'celebrate' });

        expect(res.status).toBe(200);
        expect(res.body.type).toBe('celebrate');
    });

    it('returns 404 when strategy does not exist', async () => {
        const res = await request(createApp())
            .patch('/strategy/important-dates/nonexistent')
            .send({ label: 'Something' });

        expect(res.status).toBe(404);
    });

    it('returns 400 when type is invalid', async () => {
        await seedStrategy([{ id: 'date-1', label: 'Test', date: '2024-07-15', type: 'promote' }]);

        const res = await request(createApp()).patch('/strategy/important-dates/date-1').send({ type: 'invalid-type' });

        expect(res.status).toBe(400);
        expect(res.body.error.code).toBe('VALIDATION_ERROR');
    });
});
