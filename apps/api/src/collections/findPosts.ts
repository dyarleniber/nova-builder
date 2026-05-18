import type { MongoClient, Filter } from 'mongodb';
import type { Config, PostDocument, PostStatus } from '../types.js';

export interface FindPostsFilter {
    status?: PostStatus;
    pillar?: string;
    after?: Date;
    before?: Date;
}

export interface FindPostsOptions {
    filter?: FindPostsFilter;
    limit?: number;
    skip?: number;
}

interface Dependencies {
    mongoClient: () => MongoClient;
    config: Config;
}

export type FindPosts = (workspaceId: string, options?: FindPostsOptions) => Promise<PostDocument[]>;

type Factory = (deps: Dependencies) => FindPosts;

export const findPostsFactory: Factory = ({ mongoClient, config }) => {
    return async (workspaceId, options = {}) => {
        const { filter = {}, limit = 100, skip = 0 } = options;
        const query: Filter<PostDocument> = { workspaceId, status: { $ne: 'deleted' as PostStatus } };

        if (filter.status) {
            query.status = filter.status;
        }
        if (filter.pillar) {
            query.pillar = filter.pillar;
        }
        if (filter.after ?? filter.before) {
            query.scheduledAt = {};
            if (filter.after) (query.scheduledAt as Record<string, unknown>)['$gte'] = filter.after;
            if (filter.before) (query.scheduledAt as Record<string, unknown>)['$lte'] = filter.before;
        }

        return mongoClient()
            .db()
            .collection<PostDocument>(config.db.collections.posts)
            .find(query)
            .sort({ scheduledAt: 1, createdAt: -1 })
            .skip(skip)
            .limit(limit)
            .toArray() as Promise<PostDocument[]>;
    };
};
