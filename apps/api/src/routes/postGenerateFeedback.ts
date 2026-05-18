import type { RequestHandler, Request } from 'express';
import type { MongoClient } from 'mongodb';
import type { Config, GetCurrentDate, GenerationFeedbackDocument } from '../types.js';
import { GenerationFeedbackSchema } from '@nova-builder/validators';
import { randomUUID } from 'crypto';

interface Dependencies {
    mongoClient: () => MongoClient;
    config: Config;
    getCurrentDate: GetCurrentDate;
}

type Factory = (deps: Dependencies) => RequestHandler;

export const postGenerateFeedbackFactory: Factory = ({ mongoClient, config, getCurrentDate }) => {
    return async (req: Request, res, next) => {
        try {
            const workspaceId = (req as Request & { workspaceId: string }).workspaceId;
            const result = GenerationFeedbackSchema.safeParse(req.body);
            if (!result.success) {
                res.status(400).json({ error: { code: 'VALIDATION_ERROR', details: result.error.flatten() } });
                return;
            }

            const { postId, feedbackType, reason } = result.data;

            const doc: GenerationFeedbackDocument = {
                id: randomUUID(),
                workspaceId,
                postId,
                feedbackType,
                reason: reason ?? null,
                createdAt: getCurrentDate()
            };

            await mongoClient()
                .db()
                .collection<GenerationFeedbackDocument>(config.db.collections.generationFeedback)
                .insertOne(doc);

            res.status(201).json({ id: doc.id });
        } catch (err) {
            next(err);
        }
    };
};
