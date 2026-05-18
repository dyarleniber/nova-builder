import type { RequestHandler, Request } from 'express';
import type { MongoClient } from 'mongodb';
import type { Config, FeedbackDocument } from '../types.js';
import { SubmitFeedbackSchema } from '@nova-builder/validators';
import { randomUUID } from 'crypto';

interface Dependencies {
    mongoClient: () => MongoClient;
    config: Config;
}

type Factory = (deps: Dependencies) => RequestHandler;

export const postFeedbackFactory: Factory = ({ mongoClient, config }) => {
    return async (req: Request, res, next) => {
        try {
            const workspaceId = (req as Request & { workspaceId: string }).workspaceId;
            const userId = (req as Request & { userId: string }).userId;
            const result = SubmitFeedbackSchema.safeParse(req.body);
            if (!result.success) {
                res.status(400).json({ error: { code: 'VALIDATION_ERROR', details: result.error.flatten() } });
                return;
            }
            const now = new Date();
            const doc: FeedbackDocument = {
                id: randomUUID(),
                workspaceId,
                userId,
                rating: result.data.rating,
                text: result.data.text ?? null,
                route: result.data.route ?? null,
                createdAt: now
            };
            await mongoClient().db().collection<FeedbackDocument>(config.db.collections.feedback).insertOne(doc);

            res.status(201).json(doc);
        } catch (err) {
            next(err);
        }
    };
};
