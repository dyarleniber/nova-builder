import type { RequestHandler, Request } from 'express';
import type { MongoClient } from 'mongodb';
import type { Config, GetCurrentDate } from '../types.js';
import { StrategyFromQuestionnaireSchema } from '@nova-builder/validators';
import { randomUUID } from 'crypto';

interface Dependencies {
    mongoClient: () => MongoClient;
    config: Config;
    getCurrentDate: GetCurrentDate;
}

type Factory = (deps: Dependencies) => RequestHandler;

export const postStrategyFromQuestionnaireFactory: Factory = ({ mongoClient, config, getCurrentDate }) => {
    return async (req: Request, res, next) => {
        try {
            const workspaceId = (req as Request & { workspaceId: string }).workspaceId;
            const result = StrategyFromQuestionnaireSchema.safeParse(req.body);
            if (!result.success) {
                res.status(400).json({ error: { code: 'VALIDATION_ERROR', details: result.error.flatten() } });
                return;
            }
            const now = getCurrentDate();
            const data = result.data;
            await mongoClient()
                .db()
                .collection(config.db.collections.strategies)
                .updateOne(
                    { workspaceId },
                    {
                        $set: {
                            goals: data.goals,
                            cadence: data.cadence ?? null,
                            platforms: data.platforms,
                            pillars: data.pillars ?? [],
                            targetAudience: data.targetAudience ?? null,
                            updatedAt: now
                        },
                        $setOnInsert: {
                            id: randomUUID(),
                            workspaceId,
                            importantDates: [],
                            createdAt: now
                        }
                    },
                    { upsert: true }
                );
            const updated = await mongoClient()
                .db()
                .collection(config.db.collections.strategies)
                .findOne({ workspaceId });
            res.json(updated);
        } catch (err) {
            next(err);
        }
    };
};
