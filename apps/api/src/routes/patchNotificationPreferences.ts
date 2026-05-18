import type { RequestHandler, Request } from 'express';
import type { betterAuth } from 'better-auth';
import type { NotificationPreferences } from '@nova-builder/types';
import { PatchNotificationPreferencesSchema } from '@nova-builder/validators';

const DEFAULT_PREFERENCES: NotificationPreferences = {
    channels: { email: true, inApp: true },
    events: { postsReady: true, postsPublished: true, failures: true, weeklyDigest: true }
};

interface Dependencies {
    auth: ReturnType<typeof betterAuth>;
}

type Factory = (deps: Dependencies) => RequestHandler;

export const patchNotificationPreferencesFactory: Factory = ({ auth }) => {
    return async (req: Request, res, next) => {
        try {
            const result = PatchNotificationPreferencesSchema.safeParse(req.body);
            if (!result.success) {
                res.status(400).json({ error: { code: 'VALIDATION_ERROR', details: result.error.flatten() } });
                return;
            }

            const sessionResult = await auth.api.getSession({
                headers: new Headers({ Authorization: req.headers.authorization ?? '' })
            });

            const userRecord = sessionResult?.user as Record<string, unknown> | undefined;
            const rawPrefs = userRecord?.notificationPreferences;

            let existing: NotificationPreferences;
            try {
                existing =
                    typeof rawPrefs === 'string'
                        ? (JSON.parse(rawPrefs) as NotificationPreferences)
                        : rawPrefs
                          ? (rawPrefs as NotificationPreferences)
                          : DEFAULT_PREFERENCES;
            } catch {
                existing = DEFAULT_PREFERENCES;
            }

            const merged: NotificationPreferences = {
                channels: result.data.channels ?? existing.channels,
                events: result.data.events ?? existing.events
            };

            await auth.api.updateUser({
                headers: new Headers({ Authorization: req.headers.authorization ?? '' }),
                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                body: { notificationPreferences: JSON.stringify(merged) } as any
            });

            res.json(merged);
        } catch (err) {
            next(err);
        }
    };
};
