import type { RequestHandler, Request } from 'express';
import type { MongoClient } from 'mongodb';
import type { Config, TemplateDocument } from '../types.js';

interface Dependencies {
    mongoClient: () => MongoClient;
    config: Config;
}

type Factory = (deps: Dependencies) => RequestHandler;

export const getTemplatesFactory: Factory = ({ mongoClient, config }) => {
    return async (req: Request, res, next) => {
        try {
            const workspaceId = (req as Request & { workspaceId: string }).workspaceId;
            const { category } = req.query;

            const filter: Record<string, unknown> = {
                $or: [{ workspaceId }, { isSystem: true }]
            };

            if (category && typeof category === 'string') {
                filter['category'] = category;
            }

            const templates = await mongoClient()
                .db()
                .collection<TemplateDocument>(config.db.collections.templates)
                .find(filter)
                .sort({ isSystem: -1, createdAt: 1 })
                .toArray();

            res.json(templates);
        } catch (err) {
            next(err);
        }
    };
};
