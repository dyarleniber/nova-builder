import type { RequestHandler } from 'express';
import type { GenerationQueue } from '../infrastructure/queues/generationQueue.js';

interface Dependencies {
    generationQueue: GenerationQueue;
}

type Factory = (deps: Dependencies) => RequestHandler;

export const getGenerationJobFactory: Factory = ({ generationQueue }) => {
    return async (req, res, next) => {
        try {
            const jobId = String(req.params.jobId);
            const job = await generationQueue.getJob(jobId);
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
