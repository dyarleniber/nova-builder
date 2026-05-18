import type { RequestHandler, Request } from 'express';
import type { MongoClient } from 'mongodb';
import type { Config, TemplateDocument } from '../types.js';

interface Dependencies {
    mongoClient: () => MongoClient;
    config: Config;
}

type Factory = (deps: Dependencies) => RequestHandler;

export const getTemplateFactory: Factory = ({ mongoClient, config }) => {
    return async (req: Request, res, next) => {
        try {
            const workspaceId = (req as Request & { workspaceId: string }).workspaceId;
            const { templateId } = req.params;

            const template = await mongoClient()
                .db()
                .collection<TemplateDocument>(config.db.collections.templates)
                .findOne({
                    id: templateId,
                    $or: [{ workspaceId }, { isSystem: true }]
                });

            if (!template) {
                res.status(404).json({ error: { code: 'NOT_FOUND' } });
                return;
            }

            res.json(template);
        } catch (err) {
            next(err);
        }
    };
};
