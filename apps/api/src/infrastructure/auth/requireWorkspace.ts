import type { Request, Response, NextFunction } from 'express';
import type { MongoClient } from 'mongodb';
import type { Config, Logger } from '../../types.js';

interface Dependencies {
    mongoClient: () => MongoClient;
    config: Config;
    logger: Logger;
}

export const requireWorkspaceFactory = ({ mongoClient, config, logger }: Dependencies) => {
    return async (req: Request, res: Response, next: NextFunction): Promise<void> => {
        const userId = (req as Request & { userId?: string }).userId;
        if (!userId) {
            res.status(401).json({ error: { code: 'UNAUTHENTICATED' } });
            return;
        }
        const workspace = await mongoClient()
            .db()
            .collection(config.db.collections.workspaces)
            .findOne({ ownerId: userId });

        if (!workspace) {
            logger.warn('No workspace found for user', { userId });
            res.status(403).json({ error: { code: 'NO_WORKSPACE', message: 'Workspace not found' } });
            return;
        }
        (req as Request & { workspaceId: string }).workspaceId = workspace.id as string;
        next();
    };
};
