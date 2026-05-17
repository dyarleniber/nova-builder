import request from 'supertest';
import express from 'express';
import type { Request } from 'express';
import { jest } from '@jest/globals';

const mockUpdateUser = jest.fn<() => Promise<{ user: unknown }>>().mockResolvedValue({ user: {} });

jest.unstable_mockModule('../../../src/auth.js', () => ({
    getAuth: () => ({ api: { updateUser: mockUpdateUser } }),
    initAuth: jest.fn()
}));

const { patchMeFactory } = await import('../../../src/routes/patchMe.js');

afterEach(() => {
    mockUpdateUser.mockClear();
});

const createApp = () => {
    const patchMe = patchMeFactory();

    const app = express();
    app.use(express.json());
    app.use((req: Request, _res, next) => {
        (req as Request & { userId: string; workspaceId: string }).userId = 'user-1';
        (req as Request & { userId: string; workspaceId: string }).workspaceId = 'workspace-1';
        next();
    });
    app.patch('/me', patchMe);
    return app;
};

describe('PATCH /me', () => {
    it('returns 200 with success:true when payload is valid', async () => {
        const app = createApp();

        const res = await request(app).patch('/me').set('Authorization', 'Bearer token').send({ name: 'Alice' });

        expect(res.status).toBe(200);
        expect(res.body).toEqual({ success: true });
    });

    it('forwards only the provided fields to Better Auth', async () => {
        const app = createApp();

        await request(app).patch('/me').set('Authorization', 'Bearer token').send({ locale: 'fr' });

        expect(mockUpdateUser).toHaveBeenCalledTimes(1);
        const call = (mockUpdateUser as jest.MockedFunction<typeof mockUpdateUser>).mock.calls[0][0] as {
            body: Record<string, unknown>;
        };
        expect(call.body).toEqual({ locale: 'fr' });
        expect(call.body).not.toHaveProperty('name');
        expect(call.body).not.toHaveProperty('timezone');
    });

    it('stringifies notificationPreferences before forwarding to Better Auth', async () => {
        const app = createApp();
        const prefs = {
            channels: { email: true, inApp: false },
            events: { postsReady: true, postsPublished: false, failures: true, weeklyDigest: false }
        };

        await request(app).patch('/me').set('Authorization', 'Bearer token').send({ notificationPreferences: prefs });

        const call = (mockUpdateUser as jest.MockedFunction<typeof mockUpdateUser>).mock.calls[0][0] as {
            body: Record<string, unknown>;
        };
        expect(call.body.notificationPreferences).toBe(JSON.stringify(prefs));
    });

    it('returns 400 VALIDATION_ERROR when payload is invalid', async () => {
        const app = createApp();

        const res = await request(app).patch('/me').set('Authorization', 'Bearer token').send({ name: '' });

        expect(res.status).toBe(400);
        expect(res.body.error.code).toBe('VALIDATION_ERROR');
        expect(mockUpdateUser).not.toHaveBeenCalled();
    });

    it('returns 400 VALIDATION_ERROR for an invalid image URL', async () => {
        const app = createApp();

        const res = await request(app).patch('/me').set('Authorization', 'Bearer token').send({ image: 'not-a-url' });

        expect(res.status).toBe(400);
        expect(res.body.error.code).toBe('VALIDATION_ERROR');
    });
});
