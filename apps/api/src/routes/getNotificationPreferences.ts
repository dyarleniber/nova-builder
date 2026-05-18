import type { RequestHandler, Request } from 'express';
import type { betterAuth } from 'better-auth';
import type { NotificationPreferences } from '@nova-builder/types';

const DEFAULT_PREFERENCES: NotificationPreferences = {
    channels: { email: true, inApp: true },
    events: { postsReady: true, postsPublished: true, failures: true, weeklyDigest: true }
};

interface Dependencies {
    auth: ReturnType<typeof betterAuth>;
}

type Factory = (deps: Dependencies) => RequestHandler;

export const getNotificationPreferencesFactory: Factory = ({ auth }) => {
    return async (req: Request, res, next) => {
        try {
            const sessionResult = await auth.api.getSession({
                headers: new Headers({ Authorization: req.headers.authorization ?? '' })
            });

            const userRecord = sessionResult?.user as Record<string, unknown> | undefined;
            const rawPrefs = userRecord?.notificationPreferences;

            if (!rawPrefs) {
                res.json(DEFAULT_PREFERENCES);
                return;
            }

            let parsed: NotificationPreferences;
            try {
                parsed =
                    typeof rawPrefs === 'string'
                        ? (JSON.parse(rawPrefs) as NotificationPreferences)
                        : (rawPrefs as NotificationPreferences);
            } catch {
                parsed = DEFAULT_PREFERENCES;
            }

            res.json(parsed);
        } catch (err) {
            next(err);
        }
    };
};
