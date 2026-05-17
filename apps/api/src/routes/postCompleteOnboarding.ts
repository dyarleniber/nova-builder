import type { RequestHandler, Request } from 'express';
import type { MongoClient } from 'mongodb';
import type { Config, GetCurrentDate } from '../types.js';

interface Dependencies {
    mongoClient: () => MongoClient;
    config: Config;
    getCurrentDate: GetCurrentDate;
}

type Factory = (deps: Dependencies) => RequestHandler;

export const postCompleteOnboardingFactory: Factory = ({ mongoClient, config, getCurrentDate }) => {
    return async (req: Request, res, next) => {
        try {
            const workspaceId = (req as Request & { workspaceId: string }).workspaceId;
            const now = getCurrentDate();
            await mongoClient()
                .db()
                .collection(config.db.collections.onboardingStates)
                .updateOne({ workspaceId }, { $set: { completedAt: now, updatedAt: now } });
            res.json({ ok: true });
        } catch (err) {
            next(err);
        }
    };
};
