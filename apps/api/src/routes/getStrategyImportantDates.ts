import type { RequestHandler, Request } from 'express';
import type { FindStrategy } from '../collections/findStrategy.js';

interface Dependencies {
    findStrategy: FindStrategy;
}

type Factory = (deps: Dependencies) => RequestHandler;

export const getStrategyImportantDatesFactory: Factory = ({ findStrategy }) => {
    return async (req: Request, res, next) => {
        try {
            const workspaceId = (req as Request & { workspaceId: string }).workspaceId;
            const strategy = await findStrategy(workspaceId);
            res.json(strategy?.importantDates ?? []);
        } catch (err) {
            next(err);
        }
    };
};
