import type { MongoClient } from 'mongodb';
import type { Config, PostDocument } from '../types.js';

interface Dependencies {
    mongoClient: () => MongoClient;
    config: Config;
}

export type FindPost = (workspaceId: string, postId: string) => Promise<PostDocument | null>;

type Factory = (deps: Dependencies) => FindPost;

export const findPostFactory: Factory = ({ mongoClient, config }) => {
    return async (workspaceId, postId) => {
        return mongoClient()
            .db()
            .collection<PostDocument>(config.db.collections.posts)
            .findOne({ id: postId, workspaceId, status: { $ne: 'deleted' } }) as Promise<PostDocument | null>;
    };
};
