import type { RequestHandler, Request } from 'express';
import type { MongoClient } from 'mongodb';
import type { Config, GetCurrentDate } from '../types.js';
import { CreateImportantDateSchema } from '@nova-builder/validators';
import { randomUUID } from 'crypto';

interface Dependencies {
    mongoClient: () => MongoClient;
    config: Config;
    getCurrentDate: GetCurrentDate;
}

type Factory = (deps: Dependencies) => RequestHandler;

export const postStrategyImportantDateFactory: Factory = ({ mongoClient, config, getCurrentDate }) => {
    return async (req: Request, res, next) => {
        try {
            const workspaceId = (req as Request & { workspaceId: string }).workspaceId;
            const result = CreateImportantDateSchema.safeParse(req.body);
            if (!result.success) {
                res.status(400).json({ error: { code: 'VALIDATION_ERROR', details: result.error.flatten() } });
                return;
            }
            const now = getCurrentDate();
            const newDate = {
                id: randomUUID(),
                label: result.data.label,
                date: result.data.date,
                type: result.data.type
            };
            await mongoClient()
                .db()
                .collection(config.db.collections.strategies)
                .updateOne(
                    { workspaceId },
                    {
                        // eslint-disable-next-line @typescript-eslint/no-explicit-any
                        $push: { importantDates: newDate } as any,
                        $set: { updatedAt: now },
                        $setOnInsert: {
                            id: randomUUID(),
                            workspaceId,
                            goals: [],
                            cadence: null,
                            platforms: [],
                            pillars: [],
                            targetAudience: null,
                            createdAt: now
                        }
                    },
                    { upsert: true }
                );
            res.status(201).json(newDate);
        } catch (err) {
            next(err);
        }
    };
};
