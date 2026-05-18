import type { RequestHandler, Request } from 'express';
import type { MongoClient } from 'mongodb';
import type { Config } from '../types.js';
import { MarkNotificationsReadSchema } from '@nova-builder/validators';

interface Dependencies {
    mongoClient: () => MongoClient;
    config: Config;
}

type Factory = (deps: Dependencies) => RequestHandler;

export const postNotificationsMarkReadFactory: Factory = ({ mongoClient, config }) => {
    return async (req: Request, res, next) => {
        try {
            const workspaceId = (req as Request & { workspaceId: string }).workspaceId;
            const result = MarkNotificationsReadSchema.safeParse(req.body);
            if (!result.success) {
                res.status(400).json({ error: { code: 'VALIDATION_ERROR', details: result.error.flatten() } });
                return;
            }
            const { ids, all } = result.data;
            const now = new Date();

            const collection = mongoClient().db().collection(config.db.collections.notifications);

            let filter: Record<string, unknown>;
            if (all === true) {
                filter = { workspaceId, readAt: null };
            } else {
                filter = { workspaceId, id: { $in: ids } };
            }

            const updateResult = await collection.updateMany(filter, { $set: { readAt: now } });

            res.json({ updated: updateResult.modifiedCount });
        } catch (err) {
            next(err);
        }
    };
};
