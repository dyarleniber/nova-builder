import type { RequestHandler, Request } from 'express';
import type { MongoClient } from 'mongodb';
import type { Config, GetCurrentDate } from '../types.js';
import { CreateProductSchema } from '@nova-builder/validators';
import { randomUUID } from 'crypto';

interface Dependencies {
    mongoClient: () => MongoClient;
    config: Config;
    getCurrentDate: GetCurrentDate;
}

type Factory = (deps: Dependencies) => RequestHandler;

export const postBrandKitProductFactory: Factory = ({ mongoClient, config, getCurrentDate }) => {
    return async (req: Request, res, next) => {
        try {
            const workspaceId = (req as Request & { workspaceId: string }).workspaceId;
            const result = CreateProductSchema.safeParse(req.body);
            if (!result.success) {
                res.status(400).json({ error: { code: 'VALIDATION_ERROR', details: result.error.flatten() } });
                return;
            }
            const now = getCurrentDate();
            const count = await mongoClient()
                .db()
                .collection(config.db.collections.products)
                .countDocuments({ workspaceId });
            const product = {
                id: randomUUID(),
                workspaceId,
                name: result.data.name,
                description: result.data.description ?? null,
                price: result.data.price ?? null,
                url: result.data.url ?? null,
                promoteInNextCampaign: result.data.promoteInNextCampaign,
                sortOrder: count,
                createdAt: now,
                updatedAt: now
            };
            await mongoClient().db().collection(config.db.collections.products).insertOne(product);
            res.status(201).json(product);
        } catch (err) {
            next(err);
        }
    };
};
