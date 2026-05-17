import type { RequestHandler } from 'express';
import type { IngestionQueue } from '../infrastructure/queues/ingestionQueue.js';

interface Dependencies {
    ingestionQueue: IngestionQueue;
}

type Factory = (deps: Dependencies) => RequestHandler;

export const getIngestWebsiteJobFactory: Factory = ({ ingestionQueue }) => {
    return async (req, res, next) => {
        try {
            const jobId = String(req.params.jobId);
            const job = await ingestionQueue.getJob(jobId);
            if (!job) {
                res.status(404).json({ error: { code: 'JOB_NOT_FOUND' } });
                return;
            }
            const state = await job.getState();
            res.json({
                jobId: job.id,
                status: state,
                failedReason: job.failedReason ?? null
            });
        } catch (err) {
            next(err);
        }
    };
};
