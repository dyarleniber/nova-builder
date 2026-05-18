import type { RequestHandler, Request } from 'express';
import type { MongoClient } from 'mongodb';
import type { Config, GetCurrentDate, Logger, BrandKitDocument, StrategyDocument, AssetDocument } from '../types.js';
import type { TextGenerator } from '../infrastructure/ai/text/TextGenerator.js';
import type { ImageGenerator } from '../infrastructure/ai/image/ImageGenerator.js';
import { GenerateOnDemandSchema } from '@nova-builder/validators';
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

export const postGenerateOnDemandFactory: Factory = (deps) => {
    const generatePost = generatePostFactory(deps);

    return async (req: Request, res, next) => {
        try {
            const workspaceId = (req as Request & { workspaceId: string }).workspaceId;
            const result = GenerateOnDemandSchema.safeParse(req.body);
            if (!result.success) {
                res.status(400).json({ error: { code: 'VALIDATION_ERROR', details: result.error.flatten() } });
                return;
            }

            const input = result.data;
            const variantCount = input.variantCount ?? 3;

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

            let assets: AssetDocument[] = [];
            if (input.type === 'asset') {
                const asset = await deps
                    .mongoClient()
                    .db()
                    .collection<AssetDocument>(deps.config.db.collections.assets)
                    .findOne({ id: input.assetId, workspaceId, status: 'ready' });
                if (asset) assets = [asset];
            }

            // Derive a context-aware prompt injection based on starting-point type
            const extraContext =
                input.type === 'prompt'
                    ? `User request: ${input.text}`
                    : input.type === 'asset'
                      ? `Post should feature the uploaded photo${input.prompt ? `: ${input.prompt}` : '.'}`
                      : null;

            const brand = {
                businessName: brandKit?.businessName ?? null,
                industry: brandKit?.industry ?? null,
                description: brandKit?.description ?? null,
                tone: brandKit?.tone ?? [],
                writingStyle: brandKit?.writingStyle ?? null,
                targetAudience: brandKit?.targetAudience ?? null,
                guidelines: brandKit?.guidelines
                    ? {
                          ...brandKit.guidelines,
                          extraInstructions: [brandKit.guidelines.extraInstructions, extraContext]
                              .filter(Boolean)
                              .join('\n')
                      }
                    : extraContext
                      ? { alwaysUse: [], avoid: [], extraInstructions: extraContext }
                      : null
            };

            const strategyCtx = {
                goals: strategy?.goals ?? [],
                platforms: strategy?.platforms ?? ['instagram'],
                pillars: strategy?.pillars ?? []
            };

            const assetRefs = assets.map((a) => ({
                id: a.id,
                publicUrl: a.publicUrl,
                category: a.category,
                tags: a.tags
            }));

            const now = deps.getCurrentDate();
            const platform = strategy?.platforms?.[0] ?? 'instagram';

            const variants = await Promise.all(
                Array.from({ length: variantCount }).map(() =>
                    generatePost({
                        workspaceId,
                        pillar: strategy?.pillars?.[0]?.name ?? null,
                        platform,
                        scheduledAt: now,
                        generationJobId: 'on-demand',
                        brand,
                        strategy: strategyCtx,
                        assets: assetRefs
                    }).then(async (post) => {
                        // On-demand drafts start as 'draft', not 'needs_approval'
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
