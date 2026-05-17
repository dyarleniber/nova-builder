import type { RequestHandler, Request } from 'express';
import type { FindAsset } from '../collections/findAsset.js';

interface Dependencies {
    findAsset: FindAsset;
}

type Factory = (deps: Dependencies) => RequestHandler;

export const getAssetFactory: Factory = ({ findAsset }) => {
    return async (req: Request, res, next) => {
        try {
            const workspaceId = (req as Request & { workspaceId: string }).workspaceId;
            const assetId = req.params['assetId'] as string;

            const asset = await findAsset(workspaceId, assetId);
            if (!asset) {
                res.status(404).json({ error: { code: 'NOT_FOUND' } });
                return;
            }

            res.json(asset);
        } catch (err) {
            next(err);
        }
    };
};
