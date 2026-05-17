import type { RequestHandler, Request } from 'express';
import type { MongoClient } from 'mongodb';
import type { Config, GetCurrentDate } from '../types.js';
import { AssetConfirmSchema } from '@nova-builder/validators';
import type { R2Storage } from '../infrastructure/storage/r2Storage.js';
import type { ClassificationQueue } from '../infrastructure/queues/classificationQueue.js';

interface Dependencies {
    mongoClient: () => MongoClient;
    config: Config;
    getCurrentDate: GetCurrentDate;
    r2Storage: R2Storage;
    classificationQueue: ClassificationQueue;
}

type Factory = (deps: Dependencies) => RequestHandler;

export const postAssetConfirmFactory: Factory = ({
    mongoClient,
    config,
    getCurrentDate,
    r2Storage,
    classificationQueue
}) => {
    return async (req: Request, res, next) => {
        try {
            const workspaceId = (req as Request & { workspaceId: string }).workspaceId;
            const assetId = String(req.params.assetId);
            const result = AssetConfirmSchema.safeParse(req.body);
            if (!result.success) {
                res.status(400).json({ error: { code: 'VALIDATION_ERROR', details: result.error.flatten() } });
                return;
            }
            const asset = await mongoClient()
                .db()
                .collection(config.db.collections.assets)
                .findOne({ id: assetId, workspaceId });
            if (!asset) {
                res.status(404).json({ error: { code: 'NOT_FOUND' } });
                return;
            }
            const publicUrl = r2Storage.getPublicUrl(asset.r2Key as string);
            const now = getCurrentDate();
            await mongoClient()
                .db()
                .collection(config.db.collections.assets)
                .updateOne(
                    { id: assetId, workspaceId },
                    {
                        $set: {
                            status: 'ready',
                            publicUrl,
                            tags: result.data.tags ?? [],
                            updatedAt: now
                        }
                    }
                );
            await classificationQueue.add('classify', {
                workspaceId,
                assetId,
                filename: asset.filename as string,
                mimeType: asset.mimeType as string
            });
            const updated = await mongoClient()
                .db()
                .collection(config.db.collections.assets)
                .findOne({ id: assetId, workspaceId });
            res.json(updated);
        } catch (err) {
            next(err);
        }
    };
};
