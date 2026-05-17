import type { MongoClient } from 'mongodb';
import type { Config, StrategyDocument } from '../types.js';

interface Dependencies {
    mongoClient: () => MongoClient;
    config: Config;
}

export type FindStrategy = (workspaceId: string) => Promise<StrategyDocument | null>;

type Factory = (deps: Dependencies) => FindStrategy;

export const findStrategyFactory: Factory = ({ mongoClient, config }) => {
    return async (workspaceId) => {
        return mongoClient()
            .db()
            .collection<StrategyDocument>(config.db.collections.strategies)
            .findOne({ workspaceId }) as Promise<StrategyDocument | null>;
    };
};
