import request from 'supertest';
import express from 'express';
import type { Request } from 'express';
import { createInMemoryDatabase, config, dropCollections } from '../db.js';
import type { Database } from '../db.js';
import { postNotificationsMarkReadFactory } from '../../../src/routes/postNotificationsMarkRead.js';
import type { NotificationDocument } from '../../../src/types.js';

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
    const postNotificationsMarkRead = postNotificationsMarkReadFactory({ mongoClient: db.mongoClient, config });

    const app = express();
    app.use(express.json());
    app.use((req: Request, _res, next) => {
        (req as Request & { workspaceId: string }).workspaceId = 'workspace-1';
        next();
    });
    app.post('/notifications/mark-read', postNotificationsMarkRead);
    return app;
};

const makeNotification = (id: string, readAt: Date | null = null): Omit<NotificationDocument, '_id'> => ({
    id,
    workspaceId: 'workspace-1',
    userId: 'user-1',
    type: 'posts_ready',
    title: 'Posts ready',
    body: 'Body',
    readAt,
    createdAt: new Date('2024-01-01T00:00:00.000Z')
});

describe('POST /notifications/mark-read', () => {
    it('marks specific notifications as read by ids', async () => {
        await db
            .mongoClient()
            .db()
            .collection(config.db.collections.notifications)
            .insertMany([makeNotification('n1'), makeNotification('n2')]);

        const res = await request(createApp())
            .post('/notifications/mark-read')
            .send({ ids: ['n1'] });

        expect(res.status).toBe(200);
        expect(res.body.updated).toBe(1);

        const n1 = await db
            .mongoClient()
            .db()
            .collection<NotificationDocument>(config.db.collections.notifications)
            .findOne({ id: 'n1' });
        expect(n1?.readAt).not.toBeNull();

        const n2 = await db
            .mongoClient()
            .db()
            .collection<NotificationDocument>(config.db.collections.notifications)
            .findOne({ id: 'n2' });
        expect(n2?.readAt).toBeNull();
    });

    it('marks all unread notifications as read when all=true', async () => {
        await db
            .mongoClient()
            .db()
            .collection(config.db.collections.notifications)
            .insertMany([makeNotification('n1'), makeNotification('n2'), makeNotification('n3')]);

        const res = await request(createApp()).post('/notifications/mark-read').send({ all: true });

        expect(res.status).toBe(200);
        expect(res.body.updated).toBe(3);

        const count = await db
            .mongoClient()
            .db()
            .collection(config.db.collections.notifications)
            .countDocuments({ workspaceId: 'workspace-1', readAt: null });
        expect(count).toBe(0);
    });

    it('does not mark notifications from another workspace', async () => {
        await db
            .mongoClient()
            .db()
            .collection(config.db.collections.notifications)
            .insertOne({ ...makeNotification('other'), workspaceId: 'workspace-other' });

        const res = await request(createApp()).post('/notifications/mark-read').send({ all: true });

        expect(res.status).toBe(200);
        expect(res.body.updated).toBe(0);
    });

    it('returns 400 when neither ids nor all is provided', async () => {
        const res = await request(createApp()).post('/notifications/mark-read').send({});

        expect(res.status).toBe(400);
        expect(res.body.error.code).toBe('VALIDATION_ERROR');
    });
});
