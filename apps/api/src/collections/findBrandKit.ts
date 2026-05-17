import type { MongoClient } from 'mongodb';
import type { Config, BrandKitDocument } from '../types.js';

interface Dependencies {
    mongoClient: () => MongoClient;
    config: Config;
}

export type FindBrandKit = (workspaceId: string) => Promise<BrandKitDocument | null>;

type Factory = (deps: Dependencies) => FindBrandKit;

export const findBrandKitFactory: Factory = ({ mongoClient, config }) => {
    return async (workspaceId) => {
        return mongoClient()
            .db()
            .collection<BrandKitDocument>(config.db.collections.brandKits)
            .findOne({ workspaceId }) as Promise<BrandKitDocument | null>;
    };
};
