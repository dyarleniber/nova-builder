import { Worker } from 'bullmq';
import { randomUUID } from 'crypto';
import { Redis } from 'ioredis';
import { MongoClient } from 'mongodb';
import { config } from '../config.js';
import { logger } from '../logger.js';
import { createVertexTextGenerator } from '../infrastructure/textGenerator.js';
import { createVertexImageGenerator } from '../infrastructure/imageGenerator.js';
import type { TextGenerator } from '../infrastructure/textGenerator.js';
import type { ImageGenerator } from '../infrastructure/imageGenerator.js';

export const QUEUE_NAME = 'post-generation';

interface GenerateWeekJobData {
    type: 'initial-week' | 'regenerate-week';
    workspaceId: string;
}

interface BrandKitDoc {
    businessName?: string | null;
    industry?: string | null;
    description?: string | null;
    tone?: string[];
    writingStyle?: string | null;
    targetAudience?: string | null;
    guidelines?: { alwaysUse: string[]; avoid: string[]; extraInstructions: string } | null;
}

interface StrategyDoc {
    goals?: string[];
    cadence?: string | null;
    platforms?: string[];
    pillars?: Array<{ name: string; description: string; percentage: number }>;
    targetAudience?: string | null;
}

interface AssetDoc {
    id: string;
    publicUrl: string | null;
    category: string;
    tags: string[];
}

interface PostRevision {
    id: string;
    caption: string;
    hashtags: string[];
    editedAt: Date;
    editedBy: string;
}

interface PostDoc {
    id: string;
    workspaceId: string;
    caption?: string | null;
    hashtags?: string[];
    imageUrl?: string | null;
    imagePrompt?: string | null;
    status?: string;
    pillar?: string | null;
    platform?: string | null;
    scheduledAt?: Date | null;
    revisions?: PostRevision[];
    updatedAt?: Date;
    createdAt?: Date;
}

const parseJson = <T>(raw: string, fallback: T): T => {
    try {
        const match = raw.match(/\{[\s\S]*\}|\[[\s\S]*\]/);
        if (match) return JSON.parse(match[0]) as T;
    } catch {
        // ignore
    }
    return fallback;
};

const generateCaption = async (
    textGenerator: TextGenerator,
    brand: BrandKitDoc,
    pillar: string,
    platform: string,
    scheduledAt: Date
): Promise<{ caption: string; hashtags: string[]; imagePrompt: string }> => {
    const brandSummary = [
        brand.businessName ? `Business: ${brand.businessName}` : null,
        brand.industry ? `Industry: ${brand.industry}` : null,
        brand.description ? `Description: ${brand.description}` : null,
        brand.tone?.length ? `Brand tone: ${brand.tone.join(', ')}` : null,
        brand.writingStyle ? `Writing style: ${brand.writingStyle}` : null,
        brand.targetAudience ? `Target audience: ${brand.targetAudience}` : null,
        brand.guidelines?.alwaysUse?.length ? `Always use: ${brand.guidelines.alwaysUse.join(', ')}` : null,
        brand.guidelines?.avoid?.length ? `Avoid: ${brand.guidelines.avoid.join(', ')}` : null
    ]
        .filter(Boolean)
        .join('\n');

    const prompt = `You are a social media copywriter. Write a ${platform} post caption for this business.

${brandSummary}
Content pillar: ${pillar}
Platform: ${platform}
Date: ${scheduledAt.toDateString()}

Respond ONLY with valid JSON:
{
  "caption": "the post caption (no hashtags)",
  "hashtags": ["tag1", "tag2", "tag3"],
  "imagePrompt": "one sentence image description for generation"
}`;

    const raw = await textGenerator.generate(prompt, {
        systemPrompt: 'You are an expert social media copywriter. Respond only with valid JSON.',
        maxTokens: 1024
    });

    return parseJson(raw, {
        caption: `Discover what we have for you this ${scheduledAt.toLocaleDateString('en-US', { weekday: 'long' })}!`,
        hashtags: ['smallbusiness', 'community'],
        imagePrompt: `Professional photo for ${brand.businessName ?? 'business'}`
    });
};

const selectPillar = (pillars: StrategyDoc['pillars'], index: number): string => {
    if (!pillars?.length) {
        const defaults = ['Education', 'Promotion', 'Behind the scenes'];
        return defaults[index % defaults.length];
    }
    return pillars[index % pillars.length].name;
};

const schedulingDates = (cadence: string | null | undefined, startDate: Date): Date[] => {
    const dates: Date[] = [];
    const count = cadence === 'daily' ? 7 : cadence === '3x_week' ? 3 : cadence === '2x_week' ? 2 : 1;
    const step = cadence === 'daily' ? 1 : cadence === '3x_week' ? 2 : cadence === '2x_week' ? 3 : 7;
    for (let i = 0; i < count; i++) {
        const d = new Date(startDate);
        d.setDate(startDate.getDate() + i * step + 1);
        d.setHours(9, 0, 0, 0);
        dates.push(d);
    }
    return dates;
};

export const createInitialWeekGenerationWorker = (mongoClient: MongoClient, redis: Redis) => {
    const textGenerator = createVertexTextGenerator({
        projectId: config.ai.vertexProjectId,
        location: config.ai.vertexLocation
    });
    const imageGenerator = createVertexImageGenerator({
        projectId: config.ai.vertexProjectId,
        location: config.ai.vertexLocation
    });

    return new Worker<GenerateWeekJobData>(
        QUEUE_NAME,
        async (job) => {
            if (job.data.type !== 'initial-week' && job.data.type !== 'regenerate-week') return;

            const { workspaceId } = job.data;
            logger.info('Starting week generation', { workspaceId, type: job.data.type });

            const db = mongoClient.db();
            const now = new Date();

            const [brandKit, strategy, assets] = await Promise.all([
                db.collection<BrandKitDoc>('brand_kits').findOne({ workspaceId }),
                db.collection<StrategyDoc>('strategies').findOne({ workspaceId }),
                db.collection<AssetDoc>('assets').find({ workspaceId, status: 'ready' }).limit(20).toArray()
            ]);

            const platform = strategy?.platforms?.[0] ?? 'instagram';
            const dates = schedulingDates(strategy?.cadence, now);

            for (let i = 0; i < dates.length; i++) {
                const scheduledAt = dates[i];
                const pillar = selectPillar(strategy?.pillars, i);

                const captionData = await generateCaption(textGenerator, brandKit ?? {}, pillar, platform, scheduledAt);

                let imageUrl: string | null = null;
                try {
                    imageUrl = await imageGenerator.generate(captionData.imagePrompt, { width: 1080, height: 1080 });
                } catch (err) {
                    logger.warn('Image generation failed for post', { workspaceId, pillar, err });
                }

                const postId = randomUUID();
                await db.collection('posts').insertOne({
                    id: postId,
                    workspaceId,
                    status: 'needs_approval',
                    caption: captionData.caption,
                    hashtags: captionData.hashtags,
                    imageUrl,
                    imagePrompt: captionData.imagePrompt,
                    pillar,
                    scheduledAt,
                    publishedAt: null,
                    sharedAt: null,
                    platform,
                    generationJobId: job.id,
                    revisions: [
                        {
                            id: randomUUID(),
                            caption: captionData.caption,
                            hashtags: captionData.hashtags,
                            editedAt: now,
                            editedBy: 'ai'
                        }
                    ],
                    createdAt: now,
                    updatedAt: now
                });

                logger.info('Post created', { workspaceId, postId, pillar, scheduledAt });
                void assets; // assets available for future prompt enrichment
            }

            logger.info('Week generation complete', { workspaceId, postsCount: dates.length });
        },
        { connection: redis, concurrency: 2 }
    );
};

export const createSinglePostGenerationWorker = (
    mongoClient: MongoClient,
    redis: Redis,
    textGenerator: TextGenerator,
    imageGenerator: ImageGenerator
) => {
    return new Worker<{ type: 'single-post'; workspaceId: string; postId: string }>(
        QUEUE_NAME,
        async (job) => {
            if (job.data.type !== 'single-post') return;
            const { workspaceId, postId } = job.data;
            logger.info('Single post regeneration', { workspaceId, postId });

            const db = mongoClient.db();
            const now = new Date();

            const [post, brandKit, strategy] = await Promise.all([
                db.collection('posts').findOne({ id: postId, workspaceId }),
                db.collection<BrandKitDoc>('brand_kits').findOne({ workspaceId }),
                db.collection<StrategyDoc>('strategies').findOne({ workspaceId })
            ]);

            if (!post) {
                logger.warn('Post not found for single generation', { postId });
                return;
            }

            const platform = (post.platform as string | undefined) ?? strategy?.platforms?.[0] ?? 'instagram';
            const pillar = (post.pillar as string | undefined) ?? selectPillar(strategy?.pillars, 0);
            const scheduledAt = (post.scheduledAt as Date | undefined) ?? now;

            const captionData = await generateCaption(textGenerator, brandKit ?? {}, pillar, platform, scheduledAt);

            let imageUrl: string | null = null;
            try {
                imageUrl = await imageGenerator.generate(captionData.imagePrompt, { width: 1080, height: 1080 });
            } catch {
                // image optional
            }

            await db.collection<PostDoc>('posts').updateOne(
                { id: postId, workspaceId },
                {
                    $set: {
                        caption: captionData.caption,
                        hashtags: captionData.hashtags,
                        imageUrl,
                        imagePrompt: captionData.imagePrompt,
                        status: 'needs_approval',
                        updatedAt: now
                    },
                    $push: {
                        revisions: {
                            id: randomUUID(),
                            caption: captionData.caption,
                            hashtags: captionData.hashtags,
                            editedAt: now,
                            editedBy: 'ai'
                        }
                    }
                }
            );

            logger.info('Single post regeneration complete', { workspaceId, postId });
        },
        { connection: redis, concurrency: 5 }
    );
};

export const createImageGenerationWorker = (mongoClient: MongoClient, redis: Redis, imageGenerator: ImageGenerator) => {
    return new Worker<{ type: 'image'; workspaceId: string; postId: string; prompt: string }>(
        QUEUE_NAME,
        async (job) => {
            if (job.data.type !== 'image') return;
            const { workspaceId, postId, prompt } = job.data;
            logger.info('Image generation job', { workspaceId, postId });

            const imageUrl = await imageGenerator.generate(prompt, { width: 1080, height: 1080 });
            const now = new Date();

            await mongoClient
                .db()
                .collection('posts')
                .updateOne({ id: postId, workspaceId }, { $set: { imageUrl, updatedAt: now } });

            logger.info('Image generation complete', { workspaceId, postId });
        },
        { connection: redis, concurrency: 3 }
    );
};
