import type { MongoClient } from 'mongodb';
import type { InMemoryQueue, MockJob } from './inMemoryQueue.js';
import type { IngestWebsiteJobData } from '../queues/ingestionQueue.js';
import type { ClassifyAssetJobData } from '../queues/classificationQueue.js';
import { logger } from '../../logger.js';

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export const registerInlineWorkers = (
    mongoClient: () => MongoClient,
    ingestionQueue: InMemoryQueue<IngestWebsiteJobData>,
    classificationQueue: InMemoryQueue<ClassifyAssetJobData>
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
};
