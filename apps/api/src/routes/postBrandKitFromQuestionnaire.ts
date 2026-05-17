import type { RequestHandler, Request } from 'express';
import type { MongoClient } from 'mongodb';
import type { Config, GetCurrentDate } from '../types.js';
import { BrandKitFromQuestionnaireSchema } from '@nova-builder/validators';
import { randomUUID } from 'crypto';

interface Dependencies {
    mongoClient: () => MongoClient;
    config: Config;
    getCurrentDate: GetCurrentDate;
}

type Factory = (deps: Dependencies) => RequestHandler;

export const postBrandKitFromQuestionnaireFactory: Factory = ({ mongoClient, config, getCurrentDate }) => {
    return async (req: Request, res, next) => {
        try {
            const workspaceId = (req as Request & { workspaceId: string }).workspaceId;
            const result = BrandKitFromQuestionnaireSchema.safeParse(req.body);
            if (!result.success) {
                res.status(400).json({ error: { code: 'VALIDATION_ERROR', details: result.error.flatten() } });
                return;
            }
            const now = getCurrentDate();
            const data = result.data;
            await mongoClient()
                .db()
                .collection(config.db.collections.brandKits)
                .updateOne(
                    { workspaceId },
                    {
                        $set: {
                            businessName: data.businessName,
                            industry: data.industry ?? null,
                            description: data.description ?? null,
                            tone: data.tone,
                            writingStyle: data.writingStyle ?? null,
                            targetAudience: data.targetAudience ?? null,
                            audienceAge: data.audienceAge ?? null,
                            audienceLocation: data.audienceLocation ?? null,
                            competitors: data.competitors ?? [],
                            updatedAt: now
                        },
                        $setOnInsert: {
                            id: randomUUID(),
                            workspaceId,
                            primaryColor: null,
                            secondaryColor: null,
                            accentColor: null,
                            logoUrl: null,
                            fontFamily: null,
                            visualStyle: null,
                            guidelines: null,
                            confidence: null,
                            createdAt: now
                        }
                    },
                    { upsert: true }
                );
            const updated = await mongoClient()
                .db()
                .collection(config.db.collections.brandKits)
                .findOne({ workspaceId });
            res.json(updated);
        } catch (err) {
            next(err);
        }
    };
};
