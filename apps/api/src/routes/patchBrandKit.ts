import type { RequestHandler, Request } from 'express';
import type { MongoClient } from 'mongodb';
import type { Config, GetCurrentDate } from '../types.js';
import { PatchBrandKitSchema } from '@nova-builder/validators';
import { randomUUID } from 'crypto';

interface Dependencies {
    mongoClient: () => MongoClient;
    config: Config;
    getCurrentDate: GetCurrentDate;
}

type Factory = (deps: Dependencies) => RequestHandler;

export const patchBrandKitFactory: Factory = ({ mongoClient, config, getCurrentDate }) => {
    return async (req: Request, res, next) => {
        try {
            const workspaceId = (req as Request & { workspaceId: string }).workspaceId;
            const result = PatchBrandKitSchema.safeParse(req.body);
            if (!result.success) {
                res.status(400).json({ error: { code: 'VALIDATION_ERROR', details: result.error.flatten() } });
                return;
            }
            const now = getCurrentDate();
            const updates = Object.fromEntries(Object.entries(result.data).filter(([, v]) => v !== undefined));
            await mongoClient()
                .db()
                .collection(config.db.collections.brandKits)
                .updateOne(
                    { workspaceId },
                    {
                        $set: { ...updates, updatedAt: now },
                        $setOnInsert: { id: randomUUID(), workspaceId, createdAt: now }
                    },
                    { upsert: true }
                );
            const updated = await mongoClient()
                .db()
                .collection(config.db.collections.brandKits)
                .findOne({ workspaceId });
            res.json(updated);
        } catch (err) {
            next(err);
        }
    };
};
