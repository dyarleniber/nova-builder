import { Redis } from 'ioredis';
import { config } from './config.js';
import { logger } from './logger.js';

let redisClient: Redis | null = null;

export const getRedisConnection = (): Redis => {
    if (config.devMocks) throw new Error('Redis is not available in dev mock mode — use in-memory queues instead');
    if (!redisClient) throw new Error('Redis client not initialized');
    return redisClient;
};

export const connectCache = async (): Promise<void> => {
    if (config.devMocks) {
        logger.info('Redis skipped (dev mock mode)');
        return;
    }
    redisClient = new Redis(config.redis.url, { maxRetriesPerRequest: null });
    redisClient.on('error', (err: Error) => logger.error('Redis error', { err }));
    logger.info('Connected to Redis');
};

export const disconnectCache = async (): Promise<void> => {
    if (config.devMocks) return;
    await redisClient?.quit();
    logger.info('Disconnected from Redis');
};
