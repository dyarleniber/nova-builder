import request from 'supertest';
import express from 'express';
import type { Request } from 'express';
import { createInMemoryDatabase, config, dropCollections } from '../db.js';
import type { Database } from '../db.js';
import { getNotificationsFactory } from '../../../src/routes/getNotifications.js';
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
    const getNotifications = getNotificationsFactory({ mongoClient: db.mongoClient, config });

    const app = express();
    app.use(express.json());
    app.use((req: Request, _res, next) => {
        (req as Request & { workspaceId: string }).workspaceId = 'workspace-1';
        next();
    });
    app.get('/notifications', getNotifications);
    return app;
};

const makeNotification = (overrides: Partial<NotificationDocument> = {}): Omit<NotificationDocument, '_id'> => ({
    id: 'notif-1',
    workspaceId: 'workspace-1',
    userId: 'user-1',
    type: 'posts_ready',
    title: 'Posts ready',
    body: 'Your posts are ready for approval',
    readAt: null,
    createdAt: new Date('2024-01-01T00:00:00.000Z'),
    ...overrides
});

describe('GET /notifications', () => {
    it('returns empty result when no notifications exist', async () => {
        const res = await request(createApp()).get('/notifications');
        expect(res.status).toBe(200);
        expect(res.body.notifications).toEqual([]);
        expect(res.body.total).toBe(0);
    });

    it('returns notifications for the workspace', async () => {
        await db.mongoClient().db().collection(config.db.collections.notifications).insertOne(makeNotification());

        const res = await request(createApp()).get('/notifications');
        expect(res.status).toBe(200);
        expect(res.body.notifications).toHaveLength(1);
        expect(res.body.notifications[0].id).toBe('notif-1');
        expect(res.body.total).toBe(1);
    });

    it('filters unread notifications when unread=true', async () => {
        await db
            .mongoClient()
            .db()
            .collection(config.db.collections.notifications)
            .insertMany([
                makeNotification({ id: 'notif-unread', readAt: null }),
                makeNotification({ id: 'notif-read', readAt: new Date() })
            ]);

        const res = await request(createApp()).get('/notifications?unread=true');
        expect(res.status).toBe(200);
        expect(res.body.notifications).toHaveLength(1);
        expect(res.body.notifications[0].id).toBe('notif-unread');
    });

    it('does not return notifications from another workspace', async () => {
        await db
            .mongoClient()
            .db()
            .collection(config.db.collections.notifications)
            .insertOne(makeNotification({ id: 'other', workspaceId: 'workspace-other' }));

        const res = await request(createApp()).get('/notifications');
        expect(res.status).toBe(200);
        expect(res.body.notifications).toHaveLength(0);
    });

    it('paginates results', async () => {
        await db
            .mongoClient()
            .db()
            .collection(config.db.collections.notifications)
            .insertMany([
                makeNotification({ id: 'n1', createdAt: new Date('2024-01-03T00:00:00.000Z') }),
                makeNotification({ id: 'n2', createdAt: new Date('2024-01-02T00:00:00.000Z') }),
                makeNotification({ id: 'n3', createdAt: new Date('2024-01-01T00:00:00.000Z') })
            ]);

        const res = await request(createApp()).get('/notifications?page=1&limit=2');
        expect(res.status).toBe(200);
        expect(res.body.notifications).toHaveLength(2);
        expect(res.body.total).toBe(3);
        expect(res.body.limit).toBe(2);
    });
});
