import type { RequestHandler, Request } from 'express';
import type { FindStrategy } from '../collections/findStrategy.js';

interface Dependencies {
    findStrategy: FindStrategy;
}

type Factory = (deps: Dependencies) => RequestHandler;

export const getStrategyFactory: Factory = ({ findStrategy }) => {
    return async (req: Request, res, next) => {
        try {
            const workspaceId = (req as Request & { workspaceId: string }).workspaceId;
            const strategy = await findStrategy(workspaceId);
            if (!strategy) {
                res.status(404).json({ error: { code: 'NOT_FOUND' } });
                return;
            }
            res.json(strategy);
        } catch (err) {
            next(err);
        }
    };
};
