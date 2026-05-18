import type { RequestHandler, Request } from 'express';
import type { MongoClient } from 'mongodb';
import type { Config, GetCurrentDate } from '../types.js';

interface Dependencies {
    mongoClient: () => MongoClient;
    config: Config;
    getCurrentDate: GetCurrentDate;
}

type Factory = (deps: Dependencies) => RequestHandler;

export const deleteStrategyImportantDateFactory: Factory = ({ mongoClient, config, getCurrentDate }) => {
    return async (req: Request, res, next) => {
        try {
            const workspaceId = (req as Request & { workspaceId: string }).workspaceId;
            const dateId = req.params.dateId;
            const now = getCurrentDate();

            const updateResult = await mongoClient()
                .db()
                .collection(config.db.collections.strategies)
                .updateOne(
                    { workspaceId },
                    {
                        // eslint-disable-next-line @typescript-eslint/no-explicit-any
                        $pull: { importantDates: { id: dateId } } as any,
                        $set: { updatedAt: now }
                    }
                );

            if (updateResult.matchedCount === 0) {
                res.status(404).json({ error: { code: 'NOT_FOUND' } });
                return;
            }

            res.sendStatus(204);
        } catch (err) {
            next(err);
        }
    };
};
