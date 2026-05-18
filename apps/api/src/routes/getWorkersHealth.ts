import type { RequestHandler } from 'express';
import type { IngestionQueue } from '../infrastructure/queues/ingestionQueue.js';
import type { ClassificationQueue } from '../infrastructure/queues/classificationQueue.js';
import type { GenerationQueue } from '../infrastructure/queues/generationQueue.js';

interface Dependencies {
    ingestionQueue: IngestionQueue;
    classificationQueue: ClassificationQueue;
    generationQueue: GenerationQueue;
}

type Factory = (deps: Dependencies) => RequestHandler;

const safeGetJobCounts = async (queue: { getJobCounts?: () => Promise<Record<string, number>> }) => {
    try {
        if (typeof queue.getJobCounts === 'function') {
            return await queue.getJobCounts();
        }
    } catch {
        // stub queues may not support this
    }
    return { waiting: 0, active: 0, completed: 0, failed: 0 };
};

export const getWorkersHealthFactory: Factory = ({ ingestionQueue, classificationQueue, generationQueue }) => {
    return async (_req, res, next) => {
        try {
            const [ingestionCounts, classificationCounts, generationCounts] = await Promise.all([
                safeGetJobCounts(ingestionQueue as unknown as { getJobCounts?: () => Promise<Record<string, number>> }),
                safeGetJobCounts(
                    classificationQueue as unknown as { getJobCounts?: () => Promise<Record<string, number>> }
                ),
                safeGetJobCounts(generationQueue as unknown as { getJobCounts?: () => Promise<Record<string, number>> })
            ]);

            res.json({
                queues: {
                    ingestionQueue: ingestionCounts,
                    classificationQueue: classificationCounts,
                    generationQueue: generationCounts
                }
            });
        } catch (err) {
            next(err);
        }
    };
};
