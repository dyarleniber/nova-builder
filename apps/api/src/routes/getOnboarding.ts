import type { RequestHandler, Request } from 'express';
import type { FindOnboardingState } from '../collections/findOnboardingState.js';

interface Dependencies {
    findOnboardingState: FindOnboardingState;
}

type Factory = (deps: Dependencies) => RequestHandler;

export const getOnboardingFactory: Factory = ({ findOnboardingState }) => {
    return async (req: Request, res, next) => {
        try {
            const workspaceId = (req as Request & { workspaceId: string }).workspaceId;
            const onboarding = await findOnboardingState(workspaceId);
            if (!onboarding) {
                res.status(404).json({ error: { code: 'NOT_FOUND' } });
                return;
            }
            res.json(onboarding);
        } catch (err) {
            next(err);
        }
    };
};
