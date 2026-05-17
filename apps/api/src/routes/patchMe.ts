import type { RequestHandler } from 'express';
import { UpdateProfileSchema } from '@nova-builder/validators';
import { getAuth } from '../auth.js';

export const patchMeFactory = (): RequestHandler => {
    return async (req, res, next) => {
        try {
            const parsed = UpdateProfileSchema.safeParse(req.body);
            if (!parsed.success) {
                res.status(400).json({ error: { code: 'VALIDATION_ERROR', details: parsed.error.flatten() } });
                return;
            }

            const { name, image, locale, timezone, notificationPreferences } = parsed.data;
            const updateFields: Record<string, unknown> = {};
            if (name !== undefined) updateFields.name = name;
            if (image !== undefined) updateFields.image = image;
            if (locale !== undefined) updateFields.locale = locale;
            if (timezone !== undefined) updateFields.timezone = timezone;
            if (notificationPreferences !== undefined) {
                updateFields.notificationPreferences = JSON.stringify(notificationPreferences);
            }

            await getAuth().api.updateUser({
                headers: new Headers({ Authorization: req.headers.authorization ?? '' }),
                body: updateFields
            });

            res.json({ success: true });
        } catch (err) {
            next(err);
        }
    };
};
