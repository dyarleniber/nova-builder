import type { MongoClient } from 'mongodb';
import type { Config, ProductDocument } from '../types.js';

interface Dependencies {
    mongoClient: () => MongoClient;
    config: Config;
}

export type FindProducts = (workspaceId: string) => Promise<ProductDocument[]>;

type Factory = (deps: Dependencies) => FindProducts;

export const findProductsFactory: Factory = ({ mongoClient, config }) => {
    return async (workspaceId) => {
        return mongoClient()
            .db()
            .collection<ProductDocument>(config.db.collections.products)
            .find({ workspaceId })
            .sort({ sortOrder: 1, createdAt: 1 })
            .toArray() as Promise<ProductDocument[]>;
    };
};
