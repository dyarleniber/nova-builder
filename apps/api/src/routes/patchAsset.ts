import type { RequestHandler, Request } from 'express';
import type { UpdateAsset } from '../collections/updateAsset.js';
import { PatchAssetSchema } from '@nova-builder/validators';

interface Dependencies {
    updateAsset: UpdateAsset;
}

type Factory = (deps: Dependencies) => RequestHandler;

export const patchAssetFactory: Factory = ({ updateAsset }) => {
    return async (req: Request, res, next) => {
        try {
            const workspaceId = (req as Request & { workspaceId: string }).workspaceId;
            const assetId = req.params['assetId'] as string;

            const result = PatchAssetSchema.safeParse(req.body);
            if (!result.success) {
                res.status(400).json({ error: { code: 'VALIDATION_ERROR', details: result.error.flatten() } });
                return;
            }

            const updated = await updateAsset(workspaceId, assetId, result.data);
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
