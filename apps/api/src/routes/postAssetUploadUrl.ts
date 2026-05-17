import type { RequestHandler, Request } from 'express';
import type { MongoClient } from 'mongodb';
import type { Config, GetCurrentDate } from '../types.js';
import { AssetUploadUrlSchema } from '@nova-builder/validators';
import type { R2Storage } from '../infrastructure/storage/r2Storage.js';
import { randomUUID } from 'crypto';

interface Dependencies {
    mongoClient: () => MongoClient;
    config: Config;
    getCurrentDate: GetCurrentDate;
    r2Storage: R2Storage;
}

type Factory = (deps: Dependencies) => RequestHandler;

export const postAssetUploadUrlFactory: Factory = ({ mongoClient, config, getCurrentDate, r2Storage }) => {
    return async (req: Request, res, next) => {
        try {
            const workspaceId = (req as Request & { workspaceId: string }).workspaceId;
            const result = AssetUploadUrlSchema.safeParse(req.body);
            if (!result.success) {
                res.status(400).json({ error: { code: 'VALIDATION_ERROR', details: result.error.flatten() } });
                return;
            }
            const { filename, mimeType, sizeBytes, category } = result.data;
            const assetId = randomUUID();
            const ext = filename.split('.').pop() ?? 'bin';
            const r2Key = `workspaces/${workspaceId}/assets/${assetId}.${ext}`;
            const uploadUrl = await r2Storage.getSignedUploadUrl(r2Key, mimeType);
            const now = getCurrentDate();
            const asset = {
                id: assetId,
                workspaceId,
                filename,
                mimeType,
                sizeBytes,
                r2Key,
                publicUrl: null,
                category,
                tags: [],
                status: 'pending' as const,
                classifiedAt: null,
                createdAt: now,
                updatedAt: now
            };
            await mongoClient().db().collection(config.db.collections.assets).insertOne(asset);
            res.json({ assetId, uploadUrl, r2Key });
        } catch (err) {
            next(err);
        }
    };
};
