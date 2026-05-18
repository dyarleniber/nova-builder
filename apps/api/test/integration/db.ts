import { MongoMemoryServer } from 'mongodb-memory-server';
import { MongoClient } from 'mongodb';
import type { Config } from '../../src/types.js';

export interface Database {
    mongoClient: () => MongoClient;
    disconnect: () => Promise<void>;
}

export const config: Config = {
    server: { port: 3001, nodeEnv: 'test' },
    api: { baseUrl: 'http://localhost:3001' },
    db: {
        uri: '',
        collections: {
            workspaces: 'workspaces',
            workspaceMembers: 'workspace_members',
            onboardingStates: 'onboarding_states',
            brandKits: 'brand_kits',
            products: 'products',
            assets: 'assets',
            strategies: 'strategies',
            posts: 'posts',
            postRevisions: 'post_revisions',
            auditLogs: 'audit_logs',
            templates: 'templates',
            generationFeedback: 'generation_feedback',
            notifications: 'notifications',
            feedback: 'feedback'
        }
    },
    redis: { url: 'redis://localhost:6379' },
    auth: { secret: 'test-secret-at-least-32-chars-long-!!', cookieDomain: undefined },
    email: { from: 'test@example.com' },
    web: { trustedOrigins: ['http://localhost:3000'] },
    storage: {
        r2Endpoint: '',
        r2AccessKeyId: '',
        r2SecretAccessKey: '',
        r2BucketName: '',
        r2PublicUrl: 'https://pub.example.com'
    },
    ai: {
        vertexProjectId: '',
        vertexLocation: 'us-central1'
    }
};

export const createInMemoryDatabase = async (): Promise<Database> => {
    const mongoServer = await MongoMemoryServer.create();
    const uri = mongoServer.getUri();
    const client = new MongoClient(uri);
    await client.connect();

    const mongoClient = () => client;

    const disconnect = async () => {
        await client.close();
        await mongoServer.stop();
    };

    return { mongoClient, disconnect };
};

export const dropCollections = async (database: Database): Promise<void> => {
    const db = database.mongoClient().db();
    const collections = Object.values(config.db.collections);
    await Promise.all(collections.map((name) => db.collection(name).deleteMany({})));
};
