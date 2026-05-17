import type { RequestHandler, Request } from 'express';
import type { MongoClient } from 'mongodb';
import type { Config, GetCurrentDate, MeResponse } from '../types.js';
import type { FindWorkspaceByOwnerId } from '../collections/findWorkspaceByOwnerId.js';
import type { FindOnboardingState } from '../collections/findOnboardingState.js';
import { getAuth } from '../auth.js';

interface Dependencies {
    mongoClient: () => MongoClient;
    config: Config;
    getCurrentDate: GetCurrentDate;
    findWorkspaceByOwnerId: FindWorkspaceByOwnerId;
    findOnboardingState: FindOnboardingState;
    bootstrapWorkspaceForUser: (userId: string, email: string) => Promise<void>;
}

type Factory = (deps: Dependencies) => RequestHandler;

export const getMeFactory: Factory = ({
    mongoClient,
    config,
    getCurrentDate,
    findWorkspaceByOwnerId,
    findOnboardingState,
    bootstrapWorkspaceForUser
}) => {
    return async (req: Request, res, next) => {
        try {
            const userId = (req as Request & { userId: string }).userId;

            const sessionResult = await getAuth().api.getSession({
                headers: new Headers({ Authorization: req.headers.authorization ?? '' })
            });

            const email = sessionResult?.user.email ?? '';
            await bootstrapWorkspaceForUser(userId, email);

            const workspace = await findWorkspaceByOwnerId(userId);
            if (!workspace) {
                res.status(500).json({ error: { code: 'BOOTSTRAP_FAILED' } });
                return;
            }

            const onboarding = await findOnboardingState(workspace.id);
            if (!onboarding) {
                res.status(500).json({ error: { code: 'ONBOARDING_NOT_FOUND' } });
                return;
            }

            const now = getCurrentDate();
            await mongoClient()
                .db()
                .collection(config.db.collections.workspaces)
                .updateOne({ id: workspace.id }, { $set: { updatedAt: now } });

            const userRecord = sessionResult?.user as Record<string, unknown> | undefined;

            const response: MeResponse = {
                user: {
                    id: sessionResult?.user.id ?? userId,
                    email,
                    emailVerified: sessionResult?.user.emailVerified ?? false,
                    name: sessionResult?.user.name ?? null,
                    image: (sessionResult?.user.image as string | null | undefined) ?? null,
                    locale: (userRecord?.locale as string | undefined) ?? 'en',
                    timezone: (userRecord?.timezone as string | undefined) ?? 'UTC',
                    notificationPreferences: null,
                    lastSeenAt: null,
                    createdAt: sessionResult?.user.createdAt ?? now,
                    updatedAt: sessionResult?.user.updatedAt ?? now
                },
                workspace: {
                    id: workspace.id,
                    name: workspace.name,
                    ownerId: workspace.ownerId,
                    settings: workspace.settings,
                    createdAt: workspace.createdAt,
                    updatedAt: workspace.updatedAt
                },
                onboarding: {
                    id: onboarding.id,
                    workspaceId: onboarding.workspaceId,
                    currentStep: onboarding.currentStep,
                    completedSteps: onboarding.completedSteps,
                    partialAnswers: onboarding.partialAnswers,
                    completedAt: onboarding.completedAt,
                    createdAt: onboarding.createdAt,
                    updatedAt: onboarding.updatedAt
                }
            };

            res.json(response);
        } catch (err) {
            next(err);
        }
    };
};
