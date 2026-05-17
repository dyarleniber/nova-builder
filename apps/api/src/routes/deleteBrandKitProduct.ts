import type { RequestHandler, Request } from 'express';
import type { MongoClient } from 'mongodb';
import type { Config } from '../types.js';

interface Dependencies {
    mongoClient: () => MongoClient;
    config: Config;
}

type Factory = (deps: Dependencies) => RequestHandler;

export const deleteBrandKitProductFactory: Factory = ({ mongoClient, config }) => {
    return async (req: Request, res, next) => {
        try {
            const workspaceId = (req as Request & { workspaceId: string }).workspaceId;
            const { productId } = req.params;
            const result = await mongoClient()
                .db()
                .collection(config.db.collections.products)
                .deleteOne({ id: productId, workspaceId });
            if (result.deletedCount === 0) {
                res.status(404).json({ error: { code: 'NOT_FOUND' } });
                return;
            }
            res.status(204).end();
        } catch (err) {
            next(err);
        }
    };
};
