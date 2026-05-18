import type { RequestHandler, Request } from 'express';
import type { MongoClient } from 'mongodb';
import type { Config, NotificationDocument } from '../types.js';

interface Dependencies {
    mongoClient: () => MongoClient;
    config: Config;
}

type Factory = (deps: Dependencies) => RequestHandler;

export const getNotificationsFactory: Factory = ({ mongoClient, config }) => {
    return async (req: Request, res, next) => {
        try {
            const workspaceId = (req as Request & { workspaceId: string }).workspaceId;
            const unread = req.query.unread === 'true';
            const page = Math.max(1, parseInt(String(req.query.page ?? '1'), 10));
            const limit = Math.min(100, Math.max(1, parseInt(String(req.query.limit ?? '20'), 10)));
            const skip = (page - 1) * limit;

            const filter: Record<string, unknown> = { workspaceId };
            if (unread) {
                filter.readAt = null;
            }

            const collection = mongoClient().db().collection<NotificationDocument>(config.db.collections.notifications);

            const [notifications, total] = await Promise.all([
                collection.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).toArray(),
                collection.countDocuments(filter)
            ]);

            res.json({ notifications, total, page, limit });
        } catch (err) {
            next(err);
        }
    };
};
