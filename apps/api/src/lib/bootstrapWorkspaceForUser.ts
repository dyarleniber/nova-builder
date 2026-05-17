import { randomUUID } from 'crypto';
import type { MongoClient } from 'mongodb';
import type { Config, GetCurrentDate, Logger } from '../types.js';

interface Dependencies {
    mongoClient: () => MongoClient;
    config: Config;
    logger: Logger;
    getCurrentDate: GetCurrentDate;
    sendWelcomeEmail: (opts: { to: string }) => Promise<void>;
}

type Factory = (deps: Dependencies) => (userId: string, email: string) => Promise<void>;

export const bootstrapWorkspaceForUserFactory: Factory = ({
    mongoClient,
    config,
    logger,
    getCurrentDate,
    sendWelcomeEmail
}) => {
    return async (userId: string, email: string): Promise<void> => {
        const db = mongoClient().db();
        const now = getCurrentDate();

        const existing = await db.collection(config.db.collections.workspaces).findOne({ ownerId: userId });

        if (existing) return;

        const workspaceId = randomUUID();
        const onboardingId = randomUUID();

        await db.collection(config.db.collections.workspaces).insertOne({
            id: workspaceId,
            name: `${email.split('@')[0]}'s workspace`,
            ownerId: userId,
            settings: {},
            createdAt: now,
            updatedAt: now
        });

        await db.collection(config.db.collections.onboardingStates).insertOne({
            id: onboardingId,
            workspaceId,
            currentStep: 1,
            completedSteps: [],
            partialAnswers: {},
            completedAt: null,
            createdAt: now,
            updatedAt: now
        });

        logger.info('Bootstrapped workspace for user', { userId, workspaceId });
        await sendWelcomeEmail({ to: email });
    };
};
