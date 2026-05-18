import type { RequestHandler, Request } from 'express';
import type { MongoClient } from 'mongodb';
import type { Config, GetCurrentDate } from '../types.js';
import { PatchImportantDateSchema } from '@nova-builder/validators';

interface Dependencies {
    mongoClient: () => MongoClient;
    config: Config;
    getCurrentDate: GetCurrentDate;
}

type Factory = (deps: Dependencies) => RequestHandler;

export const patchStrategyImportantDateFactory: Factory = ({ mongoClient, config, getCurrentDate }) => {
    return async (req: Request, res, next) => {
        try {
            const workspaceId = (req as Request & { workspaceId: string }).workspaceId;
            const dateId = req.params.dateId;
            const result = PatchImportantDateSchema.safeParse(req.body);
            if (!result.success) {
                res.status(400).json({ error: { code: 'VALIDATION_ERROR', details: result.error.flatten() } });
                return;
            }
            const now = getCurrentDate();
            const data = result.data;
            const setFields: Record<string, unknown> = { updatedAt: now };
            if (data.label !== undefined) setFields['importantDates.$[elem].label'] = data.label;
            if (data.date !== undefined) setFields['importantDates.$[elem].date'] = data.date;
            if (data.type !== undefined) setFields['importantDates.$[elem].type'] = data.type;

            const updateResult = await mongoClient()
                .db()
                .collection(config.db.collections.strategies)
                .updateOne({ workspaceId }, { $set: setFields }, { arrayFilters: [{ 'elem.id': dateId }] });

            if (updateResult.matchedCount === 0) {
                res.status(404).json({ error: { code: 'NOT_FOUND' } });
                return;
            }

            const strategy = await mongoClient()
                .db()
                .collection(config.db.collections.strategies)
                .findOne({ workspaceId });

            const updated = strategy?.importantDates?.find((d: { id: string }) => d.id === dateId);
            if (!updated) {
                res.status(404).json({ error: { code: 'NOT_FOUND' } });
                return;
            }

            res.json(updated);
        } catch (err) {
            next(err);
        }
    };
};
