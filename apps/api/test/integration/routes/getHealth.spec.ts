import request from 'supertest';
import express from 'express';
import { MongoClient } from 'mongodb';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { createInMemoryDatabase, dropCollections } from '../db.js';
import type { Database } from '../../../src/types.js';
import { getHealthFactory } from '../../../src/routes/getHealth.js';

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

const createApp = (mongoClient: () => MongoClient) => {
    const app = express();
    app.get('/health', getHealthFactory({ mongoClient }));
    return app;
};

describe('GET /health', () => {
    it('returns 200 with status ok when the database is reachable', async () => {
        const app = createApp(database.mongoClient);
        const res = await request(app).get('/health');

        expect(res.status).toBe(200);
        expect(res.body).toEqual({ status: 'ok' });
    });

    it('returns 503 when the database is unreachable', async () => {
        const mongoServer = await MongoMemoryServer.create();
        const uri = mongoServer.getUri();
        const client = new MongoClient(uri);
        await client.connect();
        await client.close();
        await mongoServer.stop();

        const deadClient = () => client;
        const app = createApp(deadClient);

        const res = await request(app).get('/health');

        expect(res.status).toBe(503);
        expect(res.body).toEqual({ status: 'error', error: 'Database unreachable' });
    });
});
