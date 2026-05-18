import type { RequestHandler, Request } from 'express';
import type { MongoClient } from 'mongodb';
import type { Config, GetCurrentDate, Logger, BrandKitDocument, StrategyDocument } from '../types.js';
import type { TextGenerator } from '../infrastructure/ai/text/TextGenerator.js';
import type { ImageGenerator } from '../infrastructure/ai/image/ImageGenerator.js';
import { GeneratePreviewSchema } from '@nova-builder/validators';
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

export const postGeneratePreviewFactory: Factory = (deps) => {
    const generatePost = generatePostFactory(deps);

    return async (req: Request, res, next) => {
        try {
            const workspaceId = (req as Request & { workspaceId: string }).workspaceId;
            const result = GeneratePreviewSchema.safeParse(req.body);
            if (!result.success) {
                res.status(400).json({ error: { code: 'VALIDATION_ERROR', details: result.error.flatten() } });
                return;
            }
            const { pillar, platform = 'instagram' } = result.data;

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

            const post = await generatePost({
                workspaceId,
                pillar: pillar ?? null,
                platform,
                scheduledAt: deps.getCurrentDate(),
                generationJobId: 'preview',
                brand: {
                    businessName: brandKit?.businessName ?? null,
                    industry: brandKit?.industry ?? null,
                    description: brandKit?.description ?? null,
                    tone: brandKit?.tone ?? [],
                    writingStyle: brandKit?.writingStyle ?? null,
                    targetAudience: brandKit?.targetAudience ?? null,
                    guidelines: brandKit?.guidelines ?? null
                },
                strategy: {
                    goals: strategy?.goals ?? [],
                    platforms: strategy?.platforms ?? [platform],
                    pillars: strategy?.pillars ?? []
                },
                assets: []
            });

            // Soft-delete the preview post so it doesn't appear in the real calendar
            await deps
                .mongoClient()
                .db()
                .collection(deps.config.db.collections.posts)
                .updateOne({ id: post.id }, { $set: { status: 'deleted' } });

            res.json({ ...post, status: 'draft' });
        } catch (err) {
            next(err);
        }
    };
};
