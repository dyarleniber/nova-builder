import type { MongoClient } from 'mongodb';
import type { Config, GetCurrentDate } from '../types.js';

interface Dependencies {
    mongoClient: () => MongoClient;
    config: Config;
    getCurrentDate: GetCurrentDate;
}

export type RemovePost = (workspaceId: string, postId: string) => Promise<boolean>;

type Factory = (deps: Dependencies) => RemovePost;

export const removePostFactory: Factory = ({ mongoClient, config, getCurrentDate }) => {
    return async (workspaceId, postId) => {
        const now = getCurrentDate();
        const result = await mongoClient()
            .db()
            .collection(config.db.collections.posts)
            .updateOne({ id: postId, workspaceId }, { $set: { status: 'deleted', updatedAt: now } });
        return result.matchedCount > 0;
    };
};
