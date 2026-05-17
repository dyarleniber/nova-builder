import type { MongoClient } from 'mongodb';
import type { Config, OnboardingStateDocument } from '../types.js';

export interface Dependencies {
    mongoClient: () => MongoClient;
    config: Config;
}

export type FindOnboardingState = (workspaceId: string) => Promise<OnboardingStateDocument | null>;

type Factory = (deps: Dependencies) => FindOnboardingState;

export const findOnboardingStateFactory: Factory = ({ mongoClient, config }) => {
    return async (workspaceId) => {
        return mongoClient()
            .db()
            .collection<OnboardingStateDocument>(config.db.collections.onboardingStates)
            .findOne({ workspaceId }) as Promise<OnboardingStateDocument | null>;
    };
};
