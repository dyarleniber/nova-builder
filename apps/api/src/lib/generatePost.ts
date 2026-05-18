import { randomUUID } from 'crypto';
import type { MongoClient } from 'mongodb';
import type { Config, GetCurrentDate, Logger, PostDocument, PostRevisionDocument } from '../types.js';
import type { TextGenerator } from '../infrastructure/ai/text/TextGenerator.js';
import type { ImageGenerator } from '../infrastructure/ai/image/ImageGenerator.js';

interface BrandContext {
    businessName: string | null;
    industry: string | null;
    description: string | null;
    tone: string[];
    writingStyle: string | null;
    targetAudience: string | null;
    guidelines: { alwaysUse: string[]; avoid: string[]; extraInstructions: string } | null;
}

interface StrategyContext {
    goals: string[];
    platforms: string[];
    pillars: Array<{ name: string; description: string; percentage: number }>;
}

interface AssetRef {
    id: string;
    publicUrl: string | null;
    category: string;
    tags: string[];
}

export interface GeneratePostInput {
    workspaceId: string;
    pillar: string | null;
    platform: string;
    scheduledAt: Date;
    generationJobId: string;
    brand: BrandContext;
    strategy: StrategyContext;
    assets: AssetRef[];
}

interface Dependencies {
    mongoClient: () => MongoClient;
    config: Config;
    getCurrentDate: GetCurrentDate;
    logger: Logger;
    textGenerator: TextGenerator;
    imageGenerator: ImageGenerator;
}

export type GeneratePost = (input: GeneratePostInput) => Promise<PostDocument>;

type Factory = (deps: Dependencies) => GeneratePost;

const parseJson = <T>(raw: string, fallback: T): T => {
    try {
        const match = raw.match(/\{[\s\S]*\}|\[[\s\S]*\]/);
        if (match) return JSON.parse(match[0]) as T;
    } catch {
        // ignore parse errors
    }
    return fallback;
};

export const generatePostFactory: Factory = ({
    mongoClient,
    config,
    getCurrentDate,
    logger,
    textGenerator,
    imageGenerator
}) => {
    return async (input) => {
        const { workspaceId, pillar, platform, scheduledAt, generationJobId, brand, strategy, assets } = input;

        const brandSummary = [
            brand.businessName ? `Business: ${brand.businessName}` : null,
            brand.industry ? `Industry: ${brand.industry}` : null,
            brand.description ? `Description: ${brand.description}` : null,
            brand.tone.length ? `Brand tone: ${brand.tone.join(', ')}` : null,
            brand.writingStyle ? `Writing style: ${brand.writingStyle}` : null,
            brand.targetAudience ? `Target audience: ${brand.targetAudience}` : null,
            brand.guidelines?.alwaysUse.length ? `Always use: ${brand.guidelines.alwaysUse.join(', ')}` : null,
            brand.guidelines?.avoid.length ? `Avoid: ${brand.guidelines.avoid.join(', ')}` : null,
            brand.guidelines?.extraInstructions ? `Extra instructions: ${brand.guidelines.extraInstructions}` : null
        ]
            .filter(Boolean)
            .join('\n');

        const strategySummary = [
            strategy.goals.length ? `Goals: ${strategy.goals.join(', ')}` : null,
            strategy.platforms.length ? `Platforms: ${strategy.platforms.join(', ')}` : null,
            pillar ? `Content pillar: ${pillar}` : null
        ]
            .filter(Boolean)
            .join('\n');

        const availableAssets = assets
            .filter((a) => a.publicUrl)
            .map((a) => `${a.category}: ${a.tags.join(', ')}`)
            .join('\n');

        // Stage 1 — caption
        logger.debug('generatePost: generating caption', { workspaceId });
        const captionPrompt = `You are a social media copywriter. Write an Instagram post caption for this business.

${brandSummary}

${strategySummary}

Platform: ${platform}
Scheduled date: ${scheduledAt.toISOString()}
${availableAssets ? `Available assets:\n${availableAssets}` : ''}

Respond ONLY with valid JSON:
{
  "caption": "the post caption (no hashtags, 1-3 short paragraphs)",
  "hashtags": ["tag1", "tag2"],
  "imagePrompt": "description for image generation"
}`;

        const captionRaw = await textGenerator.generate(captionPrompt, {
            systemPrompt:
                'You are an expert social media copywriter. Write compelling, authentic captions. Respond only with valid JSON.',
            maxTokens: 1024
        });

        const captionData = parseJson<{ caption: string; hashtags: string[]; imagePrompt: string }>(captionRaw, {
            caption: 'Check out what we have for you today!',
            hashtags: ['smallbusiness'],
            imagePrompt: 'Professional product photo with clean background'
        });

        // Stage 2 — critic pass
        logger.debug('generatePost: critic pass', { workspaceId });
        const criticPrompt = `Review this social media caption for quality. Fix any issues and return improved version.

Caption: ${captionData.caption}
Tone requirements: ${brand.tone.join(', ')}
${brand.guidelines?.avoid.length ? `Avoid: ${brand.guidelines.avoid.join(', ')}` : ''}

Respond ONLY with valid JSON:
{
  "caption": "the improved caption",
  "hashtags": ${JSON.stringify(captionData.hashtags)}
}`;

        const criticRaw = await textGenerator.generate(criticPrompt, {
            systemPrompt:
                'You are a content quality reviewer. Improve the caption while keeping the brand voice. Respond only with valid JSON.',
            maxTokens: 512
        });

        const finalData = parseJson<{ caption: string; hashtags: string[] }>(criticRaw, {
            caption: captionData.caption,
            hashtags: captionData.hashtags
        });

        // Stage 3 — image
        logger.debug('generatePost: generating image', { workspaceId });
        let imageUrl: string | null = null;
        try {
            imageUrl = await imageGenerator.generate(captionData.imagePrompt, { width: 1080, height: 1080 });
        } catch (err) {
            logger.warn('generatePost: image generation failed', { workspaceId, err });
        }

        const now = getCurrentDate();
        const postId = randomUUID();
        const revision: PostRevisionDocument = {
            id: randomUUID(),
            caption: finalData.caption,
            hashtags: finalData.hashtags,
            editedAt: now,
            editedBy: 'ai'
        };

        const post = {
            id: postId,
            workspaceId,
            status: 'needs_approval' as const,
            caption: finalData.caption,
            hashtags: finalData.hashtags,
            imageUrl,
            imagePrompt: captionData.imagePrompt,
            pillar,
            scheduledAt,
            publishedAt: null,
            sharedAt: null,
            platform,
            generationJobId,
            revisions: [revision],
            createdAt: now,
            updatedAt: now
        };

        await mongoClient().db().collection(config.db.collections.posts).insertOne(post);

        logger.info('generatePost: post created', { workspaceId, postId });
        return post as PostDocument;
    };
};
