import type { RequestHandler, Request } from 'express';
import { IngestWebsiteSchema } from '@nova-builder/validators';
import type { IngestionQueue } from '../infrastructure/queues/ingestionQueue.js';

interface Dependencies {
    ingestionQueue: IngestionQueue;
}

type Factory = (deps: Dependencies) => RequestHandler;

export const postIngestWebsiteFactory: Factory = ({ ingestionQueue }) => {
    return async (req: Request, res, next) => {
        try {
            const workspaceId = (req as Request & { workspaceId: string }).workspaceId;
            const result = IngestWebsiteSchema.safeParse(req.body);
            if (!result.success) {
                res.status(400).json({ error: { code: 'VALIDATION_ERROR', details: result.error.flatten() } });
                return;
            }
            const job = await ingestionQueue.add('ingest', {
                workspaceId,
                url: result.data.url
            });
            res.status(202).json({ jobId: job.id });
        } catch (err) {
            next(err);
        }
    };
};
