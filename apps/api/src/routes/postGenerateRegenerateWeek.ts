import type { RequestHandler, Request } from 'express';
import type { GenerationQueue } from '../infrastructure/queues/generationQueue.js';

interface Dependencies {
    generationQueue: GenerationQueue;
}

type Factory = (deps: Dependencies) => RequestHandler;

export const postGenerateRegenerateWeekFactory: Factory = ({ generationQueue }) => {
    return async (req: Request, res, next) => {
        try {
            const workspaceId = (req as Request & { workspaceId: string }).workspaceId;
            const job = await generationQueue.add('regenerate-week', { type: 'regenerate-week', workspaceId });
            res.status(202).json({ jobId: job.id });
        } catch (err) {
            next(err);
        }
    };
};
