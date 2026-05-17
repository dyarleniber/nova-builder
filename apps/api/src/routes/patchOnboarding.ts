import type { RequestHandler, Request } from 'express';
import type { MongoClient } from 'mongodb';
import type { Config, GetCurrentDate } from '../types.js';
import { PatchOnboardingSchema } from '@nova-builder/validators';

interface Dependencies {
    mongoClient: () => MongoClient;
    config: Config;
    getCurrentDate: GetCurrentDate;
}

type Factory = (deps: Dependencies) => RequestHandler;

export const patchOnboardingFactory: Factory = ({ mongoClient, config, getCurrentDate }) => {
    return async (req: Request, res, next) => {
        try {
            const workspaceId = (req as Request & { workspaceId: string }).workspaceId;
            const result = PatchOnboardingSchema.safeParse(req.body);
            if (!result.success) {
                res.status(400).json({ error: { code: 'VALIDATION_ERROR', details: result.error.flatten() } });
                return;
            }
            const { currentStep, completedSteps, partialAnswers } = result.data;
            const $set: Record<string, unknown> = { updatedAt: getCurrentDate() };
            if (currentStep !== undefined) $set.currentStep = currentStep;
            if (completedSteps !== undefined) $set.completedSteps = completedSteps;
            if (partialAnswers !== undefined) {
                for (const [k, v] of Object.entries(partialAnswers)) {
                    $set[`partialAnswers.${k}`] = v;
                }
            }
            await mongoClient()
                .db()
                .collection(config.db.collections.onboardingStates)
                .updateOne({ workspaceId }, { $set });
            res.json({ ok: true });
        } catch (err) {
            next(err);
        }
    };
};
