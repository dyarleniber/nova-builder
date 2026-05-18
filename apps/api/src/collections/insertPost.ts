import type { MongoClient } from 'mongodb';
import type { Config, PostDocument, GetCurrentDate } from '../types.js';

interface Dependencies {
    mongoClient: () => MongoClient;
    config: Config;
    getCurrentDate: GetCurrentDate;
}

export type InsertPostData = Omit<PostDocument, '_id' | 'createdAt' | 'updatedAt'>;
export type InsertPost = (data: InsertPostData) => Promise<PostDocument>;

type Factory = (deps: Dependencies) => InsertPost;

export const insertPostFactory: Factory = ({ mongoClient, config, getCurrentDate }) => {
    return async (data) => {
        const now = getCurrentDate();
        const doc = { ...data, createdAt: now, updatedAt: now };
        await mongoClient().db().collection(config.db.collections.posts).insertOne(doc);
        return doc as PostDocument;
    };
};
