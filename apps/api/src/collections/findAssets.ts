import type { MongoClient } from 'mongodb';
import type { Config, AssetDocument } from '../types.js';

interface Dependencies {
    mongoClient: () => MongoClient;
    config: Config;
}

export type FindAssets = (workspaceId: string) => Promise<AssetDocument[]>;

type Factory = (deps: Dependencies) => FindAssets;

export const findAssetsFactory: Factory = ({ mongoClient, config }) => {
    return async (workspaceId) => {
        return mongoClient()
            .db()
            .collection<AssetDocument>(config.db.collections.assets)
            .find({ workspaceId, status: { $ne: 'deleted' } })
            .sort({ createdAt: -1 })
            .toArray() as Promise<AssetDocument[]>;
    };
};
