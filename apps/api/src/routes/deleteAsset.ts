import type { RequestHandler, Request } from 'express';
import type { RemoveAsset } from '../collections/removeAsset.js';

interface Dependencies {
    removeAsset: RemoveAsset;
}

type Factory = (deps: Dependencies) => RequestHandler;

export const deleteAssetFactory: Factory = ({ removeAsset }) => {
    return async (req: Request, res, next) => {
        try {
            const workspaceId = (req as Request & { workspaceId: string }).workspaceId;
            const assetId = req.params['assetId'] as string;

            const deleted = await removeAsset(workspaceId, assetId);
            if (!deleted) {
                res.status(404).json({ error: { code: 'NOT_FOUND' } });
                return;
            }

            res.status(204).end();
        } catch (err) {
            next(err);
        }
    };
};
