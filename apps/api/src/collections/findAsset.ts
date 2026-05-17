import type { MongoClient } from 'mongodb';
import type { Config, AssetDocument } from '../types.js';

interface Dependencies {
    mongoClient: () => MongoClient;
    config: Config;
}

export type FindAsset = (workspaceId: string, assetId: string) => Promise<AssetDocument | null>;

type Factory = (deps: Dependencies) => FindAsset;

export const findAssetFactory: Factory = ({ mongoClient, config }) => {
    return async (workspaceId, assetId) => {
        return mongoClient()
            .db()
            .collection<AssetDocument>(config.db.collections.assets)
            .findOne({ id: assetId, workspaceId, status: { $ne: 'deleted' } }) as Promise<AssetDocument | null>;
    };
};
