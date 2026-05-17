import type { RequestHandler, Request } from 'express';
import type { FindBrandKit } from '../collections/findBrandKit.js';

interface Dependencies {
    findBrandKit: FindBrandKit;
}

type Factory = (deps: Dependencies) => RequestHandler;

export const getBrandKitFactory: Factory = ({ findBrandKit }) => {
    return async (req: Request, res, next) => {
        try {
            const workspaceId = (req as Request & { workspaceId: string }).workspaceId;
            const brandKit = await findBrandKit(workspaceId);
            res.json(brandKit ?? null);
        } catch (err) {
            next(err);
        }
    };
};
