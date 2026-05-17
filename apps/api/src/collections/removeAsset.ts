import type { MongoClient } from 'mongodb';
import type { Config, AssetDocument, GetCurrentDate } from '../types.js';

interface Dependencies {
    mongoClient: () => MongoClient;
    config: Config;
    getCurrentDate: GetCurrentDate;
}

export type RemoveAsset = (workspaceId: string, assetId: string) => Promise<boolean>;

type Factory = (deps: Dependencies) => RemoveAsset;

export const removeAssetFactory: Factory = ({ mongoClient, config, getCurrentDate }) => {
    return async (workspaceId, assetId) => {
        const result = await mongoClient()
            .db()
            .collection<AssetDocument>(config.db.collections.assets)
            .updateOne(
                { id: assetId, workspaceId, status: { $ne: 'deleted' } },
                { $set: { status: 'deleted', updatedAt: getCurrentDate() } }
            );
        return result.modifiedCount > 0;
    };
};
