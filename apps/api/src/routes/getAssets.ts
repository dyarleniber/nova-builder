import type { RequestHandler, Request } from 'express';
import type { FindAssets } from '../collections/findAssets.js';

interface Dependencies {
    findAssets: FindAssets;
}

type Factory = (deps: Dependencies) => RequestHandler;

export const getAssetsFactory: Factory = ({ findAssets }) => {
    return async (req: Request, res, next) => {
        try {
            const workspaceId = (req as Request & { workspaceId: string }).workspaceId;
            const { category, tag, after, before, limit, skip } = req.query as Record<string, string | undefined>;

            const assets = await findAssets(workspaceId, {
                filter: {
                    category,
                    tag,
                    after: after ? new Date(after) : undefined,
                    before: before ? new Date(before) : undefined
                },
                limit: limit ? parseInt(limit, 10) : undefined,
                skip: skip ? parseInt(skip, 10) : undefined
            });

            res.json(assets);
        } catch (err) {
            next(err);
        }
    };
};
