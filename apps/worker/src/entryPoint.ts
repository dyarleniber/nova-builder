import 'dotenv/config';
import { Redis } from 'ioredis';
import { MongoClient } from 'mongodb';
import { config } from './config.js';
import { logger } from './logger.js';
import { createWebsiteIngestionWorker } from './workers/websiteIngestion.js';
import { createAssetClassificationWorker } from './workers/assetClassification.js';
import {
    createInitialWeekGenerationWorker,
    createSinglePostGenerationWorker,
    createImageGenerationWorker
} from './workers/initialWeekGeneration.js';
import { createVertexTextGenerator } from './infrastructure/textGenerator.js';
import { createVertexImageGenerator } from './infrastructure/imageGenerator.js';

const start = async () => {
    if (config.devMocks) {
        logger.info('Worker: mock mode — processors run inside API process. Idling.');
        const shutdown = () => process.exit(0);
        process.on('SIGTERM', shutdown);
        process.on('SIGINT', shutdown);
        setInterval(() => {}, 1 << 30);
        return;
    }

    const redis = new Redis(config.redis.url, { maxRetriesPerRequest: null });
    const mongoClient = new MongoClient(config.db.uri);
    await mongoClient.connect();
    logger.info('Worker connected to Redis and MongoDB');

    const textGenerator = createVertexTextGenerator({
        projectId: config.ai.vertexProjectId,
        location: config.ai.vertexLocation
    });
    const imageGenerator = createVertexImageGenerator({
        projectId: config.ai.vertexProjectId,
        location: config.ai.vertexLocation
    });

    const websiteIngestionWorker = createWebsiteIngestionWorker(mongoClient, redis);
    const assetClassificationWorker = createAssetClassificationWorker(mongoClient, redis);
    const initialWeekWorker = createInitialWeekGenerationWorker(mongoClient, redis);
    const singlePostWorker = createSinglePostGenerationWorker(mongoClient, redis, textGenerator, imageGenerator);
    const imageWorker = createImageGenerationWorker(mongoClient, redis, imageGenerator);

    const allWorkers = [
        websiteIngestionWorker,
        assetClassificationWorker,
        initialWeekWorker,
        singlePostWorker,
        imageWorker
    ];

    const shutdown = async () => {
        logger.info('Shutting down workers...');
        await Promise.all(allWorkers.map((w) => w.close()));
        await mongoClient.close();
        redis.disconnect();
        process.exit(0);
    };

    process.on('SIGTERM', shutdown);
    process.on('SIGINT', shutdown);

    logger.info('Workers started', {
        queues: ['website-ingestion', 'asset-classification', 'post-generation']
    });
};

start().catch((err) => {
    logger.error('Failed to start worker', { err });
    process.exit(1);
});
