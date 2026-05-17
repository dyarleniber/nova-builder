import { Worker } from 'bullmq';
import { Redis } from 'ioredis';
import { MongoClient } from 'mongodb';
import { config } from '../config.js';
import { logger } from '../logger.js';
import { createVertexTextGenerator } from '../infrastructure/textGenerator.js';

export const QUEUE_NAME = 'asset-classification';

interface JobData {
    workspaceId: string;
    assetId: string;
    filename: string;
    mimeType: string;
}

const VALID_CATEGORIES = ['logo', 'product', 'team', 'lifestyle', 'background', 'other'] as const;

export const createAssetClassificationWorker = (mongoClient: MongoClient, redis: Redis) => {
    const textGenerator = createVertexTextGenerator({
        projectId: config.ai.vertexProjectId,
        location: config.ai.vertexLocation
    });

    return new Worker<JobData>(
        QUEUE_NAME,
        async (job) => {
            const { workspaceId, assetId, filename, mimeType } = job.data;
            logger.info('Classifying asset', { workspaceId, assetId, filename });

            const prompt = `Classify this image asset into exactly one category. Respond ONLY with the category word.

Filename: ${filename}
MIME type: ${mimeType}

Categories:
- logo: company logo, brand mark, icon
- product: product photo, product listing image
- team: team photo, headshot, portrait, people
- lifestyle: lifestyle shot, in-use photo, scene
- background: background texture, pattern, abstract
- other: anything else

Respond with just the single category word.`;

            const raw = await textGenerator.generate(prompt, {
                systemPrompt: 'You are an image classifier. Respond with exactly one category word.',
                maxTokens: 20
            });

            const category = raw
                .trim()
                .toLowerCase()
                .replace(/[^a-z]/g, '');
            const validCategory = VALID_CATEGORIES.includes(category as (typeof VALID_CATEGORIES)[number])
                ? category
                : 'other';

            const now = new Date();
            await mongoClient
                .db()
                .collection('assets')
                .updateOne(
                    { id: assetId, workspaceId },
                    { $set: { category: validCategory, classifiedAt: now, updatedAt: now } }
                );

            logger.info('Asset classified', { workspaceId, assetId, category: validCategory });
        },
        {
            connection: redis,
            concurrency: 5
        }
    );
};
