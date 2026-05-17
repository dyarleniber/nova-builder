import request from 'supertest';
import express from 'express';
import type { Request } from 'express';
import { jest } from '@jest/globals';
import { postIngestWebsiteFactory } from '../../../src/routes/postIngestWebsite.js';
import type { IngestionQueue } from '../../../src/infrastructure/queues/ingestionQueue.js';

const USER_ID = 'user-1';
const WORKSPACE_ID = 'workspace-1';

const mockQueueAdd = jest.fn<() => Promise<{ id: string }>>().mockResolvedValue({ id: 'job-123' });
const mockIngestionQueue = { add: mockQueueAdd } as unknown as IngestionQueue;

afterEach(() => {
    mockQueueAdd.mockClear();
});

const createApp = () => {
    const postIngestWebsite = postIngestWebsiteFactory({ ingestionQueue: mockIngestionQueue });
    const app = express();
    app.use(express.json());
    app.use((req, _res, next) => {
        (req as Request & { userId: string; workspaceId: string }).userId = USER_ID;
        (req as Request & { userId: string; workspaceId: string }).workspaceId = WORKSPACE_ID;
        next();
    });
    app.post('/onboarding/ingest-website', postIngestWebsite);
    return app;
};

describe('POST /onboarding/ingest-website', () => {
    it('returns 202 with { jobId } when URL is valid', async () => {
        const app = createApp();

        const res = await request(app).post('/onboarding/ingest-website').send({ url: 'https://example.com' });

        expect(res.status).toBe(202);
        expect(res.body).toEqual({ jobId: 'job-123' });
    });

    it('returns 400 VALIDATION_ERROR when URL is missing', async () => {
        const app = createApp();

        const res = await request(app).post('/onboarding/ingest-website').send({});

        expect(res.status).toBe(400);
        expect(res.body.error.code).toBe('VALIDATION_ERROR');
    });

    it('returns 400 VALIDATION_ERROR when URL is not a valid URL', async () => {
        const app = createApp();

        const res = await request(app).post('/onboarding/ingest-website').send({ url: 'not-a-url' });

        expect(res.status).toBe(400);
        expect(res.body.error.code).toBe('VALIDATION_ERROR');
    });

    it('calls queue.add with the correct workspaceId and url', async () => {
        const app = createApp();

        await request(app).post('/onboarding/ingest-website').send({ url: 'https://example.com' });

        expect(mockQueueAdd).toHaveBeenCalledTimes(1);
        const call = (mockQueueAdd as jest.MockedFunction<typeof mockQueueAdd>).mock.calls[0];
        expect(call[0]).toBe('ingest');
        expect(call[1]).toEqual({ workspaceId: WORKSPACE_ID, url: 'https://example.com' });
    });
});
