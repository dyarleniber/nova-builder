import { randomUUID } from 'crypto';
import type { MongoClient } from 'mongodb';
import type { InMemoryQueue, MockJob } from './inMemoryQueue.js';
import type { IngestWebsiteJobData } from '../queues/ingestionQueue.js';
import type { ClassifyAssetJobData } from '../queues/classificationQueue.js';
import type { GenerationJobData } from '../queues/generationQueue.js';
import type { ImageGenerator } from '../ai/image/ImageGenerator.js';
import { logger } from '../../logger.js';

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

const PILLARS = ['Education', 'Promotion', 'Behind the scenes'];
const PLATFORMS = ['instagram'];

export const registerInlineWorkers = (
    mongoClient: () => MongoClient,
    ingestionQueue: InMemoryQueue<IngestWebsiteJobData>,
    classificationQueue: InMemoryQueue<ClassifyAssetJobData>,
    generationQueue: InMemoryQueue<GenerationJobData>,
    imageGenerator: ImageGenerator
): void => {
    ingestionQueue.registerProcessor(async (job: MockJob<IngestWebsiteJobData>) => {
        const { workspaceId, url } = job.data;
        logger.info('[mock] website ingestion started', { workspaceId, url });
        await sleep(2000);

        const db = mongoClient().db();
        const now = new Date();

        await db.collection('brand_kits').updateOne(
            { workspaceId },
            {
                $set: {
                    businessName: 'Acme Coffee Roasters',
                    industry: 'Food & Beverage',
                    description:
                        'A boutique coffee roastery that sources single-origin beans and roasts them to order for an exceptional cup every time.',
                    tone: ['warm', 'authentic', 'knowledgeable'],
                    primaryColor: '#5C3317',
                    targetAudience: 'Coffee enthusiasts aged 25–45 who value quality over convenience.',
                    confidence: {
                        businessName: 0.95,
                        industry: 0.9,
                        description: 0.85,
                        tone: 0.8,
                        primaryColor: 0.7,
                        targetAudience: 0.75
                    },
                    updatedAt: now
                },
                $setOnInsert: { createdAt: now }
            },
            { upsert: true }
        );

        await db
            .collection('onboarding_states')
            .updateOne({ workspaceId }, { $set: { 'partialAnswers.websiteIngestComplete': true, updatedAt: now } });

        logger.info('[mock] website ingestion complete', { workspaceId });
    });

    classificationQueue.registerProcessor(async (job: MockJob<ClassifyAssetJobData>) => {
        const { workspaceId, assetId, filename } = job.data;
        logger.info('[mock] asset classification started', { workspaceId, assetId, filename });
        await sleep(500);

        const now = new Date();
        await mongoClient()
            .db()
            .collection('assets')
            .updateOne(
                { id: assetId, workspaceId },
                { $set: { category: 'product', classifiedAt: now, updatedAt: now } }
            );

        logger.info('[mock] asset classification complete', { workspaceId, assetId });
    });

    generationQueue.registerProcessor(async (job: MockJob<GenerationJobData>) => {
        const { workspaceId, type } = job.data;
        logger.info('[mock] generation job started', { workspaceId, type });
        await sleep(1500);

        const db = mongoClient().db();
        const now = new Date();

        const brandKit = await db.collection('brand_kits').findOne({ workspaceId });
        const strategy = await db.collection('strategies').findOne({ workspaceId });

        if (type === 'initial-week' || type === 'regenerate-week') {
            const today = new Date(now);
            today.setHours(9, 0, 0, 0);

            const postsToCreate = 5;
            for (let i = 0; i < postsToCreate; i++) {
                const scheduledAt = new Date(today);
                scheduledAt.setDate(today.getDate() + i + 1);

                const pillar = PILLARS[i % PILLARS.length];
                const platform = (strategy?.platforms?.[0] as string | undefined) ?? PLATFORMS[0];

                let imageUrl: string | null = null;
                try {
                    imageUrl = await imageGenerator.generate(
                        `${pillar} post for ${brandKit?.businessName ?? 'our business'}`,
                        { width: 1080, height: 1080 }
                    );
                } catch {
                    // no image in mock
                }

                const postId = randomUUID();
                await db.collection('posts').insertOne({
                    id: postId,
                    workspaceId,
                    status: 'needs_approval',
                    caption: `Here's our ${pillar.toLowerCase()} post for the week! ${brandKit?.description ?? 'We have something great for you.'}`,
                    hashtags: ['smallbusiness', 'community', pillar.toLowerCase().replace(/\s/g, '')],
                    imageUrl,
                    imagePrompt: `${pillar} post visual for ${brandKit?.businessName ?? 'business'}`,
                    pillar,
                    scheduledAt,
                    publishedAt: null,
                    sharedAt: null,
                    platform,
                    generationJobId: job.id,
                    revisions: [
                        {
                            id: randomUUID(),
                            caption: `Here's our ${pillar.toLowerCase()} post for the week!`,
                            hashtags: ['smallbusiness'],
                            editedAt: now,
                            editedBy: 'ai'
                        }
                    ],
                    createdAt: now,
                    updatedAt: now
                });
            }
            logger.info('[mock] generation complete', { workspaceId, type, count: postsToCreate });
        }
    });

    // W11 EmailDigest — stub
    // Runs daily/weekly to send digest emails of posts pending approval
    setInterval(
        async () => {
            const workspaces = await mongoClient()
                .db()
                .collection('workspaces')
                .find({}, { projection: { id: 1 } })
                .toArray();
            for (const ws of workspaces) {
                const workspaceId = ws.id as string;
                logger.info('[mock W11] EmailDigest job skipped — implement when email digest template is ready', {
                    workspaceId
                });
            }
        },
        24 * 60 * 60 * 1000
    );

    // W12 NotificationDispatch — stub
    // Handles in-app + email notification delivery for post-ready events
    setInterval(
        async () => {
            const workspaces = await mongoClient()
                .db()
                .collection('workspaces')
                .find({}, { projection: { id: 1 } })
                .toArray();
            for (const ws of workspaces) {
                const workspaceId = ws.id as string;
                logger.info('[mock W12] NotificationDispatch: dispatching for workspace', { workspaceId });
            }
        },
        5 * 60 * 1000
    );
};
