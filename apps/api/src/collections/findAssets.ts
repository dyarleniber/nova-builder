import type { MongoClient, Filter } from 'mongodb';
import type { Config, AssetDocument } from '../types.js';

export interface FindAssetsFilter {
    category?: string;
    tag?: string;
    after?: Date;
    before?: Date;
}

export interface FindAssetsOptions {
    filter?: FindAssetsFilter;
    limit?: number;
    skip?: number;
}

interface Dependencies {
    mongoClient: () => MongoClient;
    config: Config;
}

export type FindAssets = (workspaceId: string, options?: FindAssetsOptions) => Promise<AssetDocument[]>;

type Factory = (deps: Dependencies) => FindAssets;

export const findAssetsFactory: Factory = ({ mongoClient, config }) => {
    return async (workspaceId, options = {}) => {
        const { filter = {}, limit = 50, skip = 0 } = options;
        const query: Filter<AssetDocument> = { workspaceId, status: { $ne: 'deleted' } };

        if (filter.category) {
            query.category = filter.category as AssetDocument['category'];
        }
        if (filter.tag) {
            query.tags = filter.tag;
        }
        if (filter.after ?? filter.before) {
            query.createdAt = {};
            if (filter.after) (query.createdAt as Record<string, unknown>)['$gte'] = filter.after;
            if (filter.before) (query.createdAt as Record<string, unknown>)['$lte'] = filter.before;
        }

        return mongoClient()
            .db()
            .collection<AssetDocument>(config.db.collections.assets)
            .find(query)
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(limit)
            .toArray() as Promise<AssetDocument[]>;
    };
};
