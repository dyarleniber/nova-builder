import type { MongoClient } from 'mongodb';
import type { Config, AssetDocument, GetCurrentDate } from '../types.js';

export interface UpdateAssetData {
    category?: string;
    tags?: string[];
}

interface Dependencies {
    mongoClient: () => MongoClient;
    config: Config;
    getCurrentDate: GetCurrentDate;
}

export type UpdateAsset = (
    workspaceId: string,
    assetId: string,
    data: UpdateAssetData
) => Promise<AssetDocument | null>;

type Factory = (deps: Dependencies) => UpdateAsset;

export const updateAssetFactory: Factory = ({ mongoClient, config, getCurrentDate }) => {
    return async (workspaceId, assetId, data) => {
        const updates = Object.fromEntries(Object.entries(data).filter(([, v]) => v !== undefined));
        await mongoClient()
            .db()
            .collection<AssetDocument>(config.db.collections.assets)
            .updateOne(
                { id: assetId, workspaceId, status: { $ne: 'deleted' } },
                { $set: { ...updates, updatedAt: getCurrentDate() } }
            );
        return mongoClient()
            .db()
            .collection<AssetDocument>(config.db.collections.assets)
            .findOne({ id: assetId, workspaceId, status: { $ne: 'deleted' } }) as Promise<AssetDocument | null>;
    };
};
