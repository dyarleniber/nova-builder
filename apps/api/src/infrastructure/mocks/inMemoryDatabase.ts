import { MongoMemoryReplSet } from 'mongodb-memory-server';
import { MongoClient } from 'mongodb';

let replSet: MongoMemoryReplSet | null = null;
let client: MongoClient | null = null;

export const connectInMemoryDatabase = async (): Promise<MongoClient> => {
    // Single-node replica set is required for Better Auth's MongoDB adapter, which uses transactions.
    replSet = await MongoMemoryReplSet.create({ replSet: { count: 1 } });
    const uri = replSet.getUri();
    client = new MongoClient(uri);
    await client.connect();
    return client;
};

export const disconnectInMemoryDatabase = async (): Promise<void> => {
    await client?.close();
    await replSet?.stop();
};
