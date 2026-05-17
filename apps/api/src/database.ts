import { MongoClient } from 'mongodb';
import { config } from './config.js';
import { logger } from './logger.js';
import { connectInMemoryDatabase, disconnectInMemoryDatabase } from './infrastructure/mocks/inMemoryDatabase.js';

let client: MongoClient | null = null;

export const mongoClient = (): MongoClient => {
    if (!client) throw new Error('MongoDB client not initialized');
    return client;
};

export const connectDatabase = async (): Promise<void> => {
    if (config.devMocks) {
        client = await connectInMemoryDatabase();
        logger.info('Connected to in-memory MongoDB (dev mock)');
    } else {
        client = new MongoClient(config.db.uri);
        await client.connect();
        logger.info('Connected to MongoDB');
    }

    const db = client.db();
    await db.collection(config.db.collections.workspaces).createIndex({ ownerId: 1 }, { unique: true });
    await db.collection(config.db.collections.onboardingStates).createIndex({ workspaceId: 1 }, { unique: true });
};

export const disconnectDatabase = async (): Promise<void> => {
    if (config.devMocks) {
        await disconnectInMemoryDatabase();
    } else {
        await client?.close();
    }
    logger.info('Disconnected from MongoDB');
};
