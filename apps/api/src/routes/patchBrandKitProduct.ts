import type { RequestHandler, Request } from 'express';
import type { MongoClient } from 'mongodb';
import type { Config, GetCurrentDate } from '../types.js';
import { PatchProductSchema } from '@nova-builder/validators';

interface Dependencies {
    mongoClient: () => MongoClient;
    config: Config;
    getCurrentDate: GetCurrentDate;
}

type Factory = (deps: Dependencies) => RequestHandler;

export const patchBrandKitProductFactory: Factory = ({ mongoClient, config, getCurrentDate }) => {
    return async (req: Request, res, next) => {
        try {
            const workspaceId = (req as Request & { workspaceId: string }).workspaceId;
            const { productId } = req.params;
            const result = PatchProductSchema.safeParse(req.body);
            if (!result.success) {
                res.status(400).json({ error: { code: 'VALIDATION_ERROR', details: result.error.flatten() } });
                return;
            }
            const updates = Object.fromEntries(Object.entries(result.data).filter(([, v]) => v !== undefined));
            await mongoClient()
                .db()
                .collection(config.db.collections.products)
                .updateOne({ id: productId, workspaceId }, { $set: { ...updates, updatedAt: getCurrentDate() } });
            const updated = await mongoClient()
                .db()
                .collection(config.db.collections.products)
                .findOne({ id: productId, workspaceId });
            if (!updated) {
                res.status(404).json({ error: { code: 'NOT_FOUND' } });
                return;
            }
            res.json(updated);
        } catch (err) {
            next(err);
        }
    };
};
