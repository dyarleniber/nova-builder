import type { RequestHandler, Request } from 'express';
import type { MongoClient } from 'mongodb';
import type { Config, GetCurrentDate, Logger, PostDocument, BrandKitDocument, StrategyDocument } from '../types.js';
import type { TextGenerator } from '../infrastructure/ai/text/TextGenerator.js';
import type { ImageGenerator } from '../infrastructure/ai/image/ImageGenerator.js';
import { GenerateVariantsSchema } from '@nova-builder/validators';
import { generatePostFactory } from '../lib/generatePost.js';

interface Dependencies {
    mongoClient: () => MongoClient;
    config: Config;
    getCurrentDate: GetCurrentDate;
    logger: Logger;
    textGenerator: TextGenerator;
    imageGenerator: ImageGenerator;
}

type Factory = (deps: Dependencies) => RequestHandler;

export const postGenerateOnDemandVariantsFactory: Factory = (deps) => {
    const generatePost = generatePostFactory(deps);

    return async (req: Request, res, next) => {
        try {
            const workspaceId = (req as Request & { workspaceId: string }).workspaceId;
            const { draftId } = req.params;

            const result = GenerateVariantsSchema.safeParse(req.body);
            if (!result.success) {
                res.status(400).json({ error: { code: 'VALIDATION_ERROR', details: result.error.flatten() } });
                return;
            }
            const { feedbackNote } = result.data;

            const draft = await deps
                .mongoClient()
                .db()
                .collection<PostDocument>(deps.config.db.collections.posts)
                .findOne({ id: draftId, workspaceId, status: { $ne: 'deleted' } });

            if (!draft) {
                res.status(404).json({ error: { code: 'NOT_FOUND' } });
                return;
            }

            const [brandKit, strategy] = await Promise.all([
                deps
                    .mongoClient()
                    .db()
                    .collection<BrandKitDocument>(deps.config.db.collections.brandKits)
                    .findOne({ workspaceId }),
                deps
                    .mongoClient()
                    .db()
                    .collection<StrategyDocument>(deps.config.db.collections.strategies)
                    .findOne({ workspaceId })
            ]);

            const extraInstructions = [
                `Here is a previous attempt at this post — please create clearly different variants:`,
                `Previous caption: ${draft.caption}`,
                feedbackNote ? `User feedback: ${feedbackNote}` : null
            ]
                .filter(Boolean)
                .join('\n');

            const brand = {
                businessName: brandKit?.businessName ?? null,
                industry: brandKit?.industry ?? null,
                description: brandKit?.description ?? null,
                tone: brandKit?.tone ?? [],
                writingStyle: brandKit?.writingStyle ?? null,
                targetAudience: brandKit?.targetAudience ?? null,
                guidelines: {
                    alwaysUse: brandKit?.guidelines?.alwaysUse ?? [],
                    avoid: brandKit?.guidelines?.avoid ?? [],
                    extraInstructions: [brandKit?.guidelines?.extraInstructions, extraInstructions]
                        .filter(Boolean)
                        .join('\n')
                }
            };

            const now = deps.getCurrentDate();
            const platform = draft.platform ?? strategy?.platforms?.[0] ?? 'instagram';

            const variants = await Promise.all(
                Array.from({ length: 3 }).map(() =>
                    generatePost({
                        workspaceId,
                        pillar: draft.pillar,
                        platform,
                        scheduledAt: draft.scheduledAt ?? now,
                        generationJobId: 'on-demand-variant',
                        brand,
                        strategy: {
                            goals: strategy?.goals ?? [],
                            platforms: strategy?.platforms ?? [platform],
                            pillars: strategy?.pillars ?? []
                        },
                        assets: []
                    }).then(async (post) => {
                        await deps
                            .mongoClient()
                            .db()
                            .collection(deps.config.db.collections.posts)
                            .updateOne({ id: post.id }, { $set: { status: 'draft' } });
                        return { ...post, status: 'draft' as const };
                    })
                )
            );

            res.status(201).json(variants);
        } catch (err) {
            next(err);
        }
    };
};
