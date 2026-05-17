import { z } from 'zod';

export const UpdateProfileSchema = z.object({
    name: z.string().min(1).max(100).optional(),
    image: z.string().url().optional(),
    locale: z.string().min(2).max(10).optional(),
    timezone: z.string().min(1).max(100).optional(),
    notificationPreferences: z
        .object({
            channels: z.object({ email: z.boolean(), inApp: z.boolean() }),
            events: z.object({
                postsReady: z.boolean(),
                postsPublished: z.boolean(),
                failures: z.boolean(),
                weeklyDigest: z.boolean()
            })
        })
        .optional()
});

export type UpdateProfileInput = z.infer<typeof UpdateProfileSchema>;
