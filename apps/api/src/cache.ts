import { Redis } from 'ioredis';
import { config } from './config.js';
import { logger } from './logger.js';

let redisClient: Redis | null = null;

export const getRedisConnection = (): Redis => {
    if (!redisClient) throw new Error('Redis client not initialized');
    return redisClient;
};

export const connectCache = async (): Promise<void> => {
    redisClient = new Redis(config.redis.url, { maxRetriesPerRequest: null });
    redisClient.on('error', (err: Error) => logger.error('Redis error', { err }));
    logger.info('Connected to Redis');
};

export const disconnectCache = async (): Promise<void> => {
    await redisClient?.quit();
    logger.info('Disconnected from Redis');
};
