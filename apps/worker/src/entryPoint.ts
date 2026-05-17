import 'dotenv/config';
import { Redis } from 'ioredis';
import { MongoClient } from 'mongodb';
import { config } from './config.js';
import { logger } from './logger.js';
import { createWebsiteIngestionWorker } from './workers/websiteIngestion.js';
import { createAssetClassificationWorker } from './workers/assetClassification.js';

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

    const websiteIngestionWorker = createWebsiteIngestionWorker(mongoClient, redis);
    const assetClassificationWorker = createAssetClassificationWorker(mongoClient, redis);

    const shutdown = async () => {
        logger.info('Shutting down workers...');
        await Promise.all([websiteIngestionWorker.close(), assetClassificationWorker.close()]);
        await mongoClient.close();
        redis.disconnect();
        process.exit(0);
    };

    process.on('SIGTERM', shutdown);
    process.on('SIGINT', shutdown);

    logger.info('Workers started', {
        queues: ['website-ingestion', 'asset-classification']
    });
};

start().catch((err) => {
    logger.error('Failed to start worker', { err });
    process.exit(1);
});
