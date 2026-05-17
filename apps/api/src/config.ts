import { z } from 'zod';

const envSchema = z.object({
    PORT: z.coerce.number().default(3001),
    NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
    API_BASE_URL: z.string().url(),
    MONGODB_URI: z.string().min(1),
    REDIS_URL: z.string().min(1),
    BETTER_AUTH_SECRET: z.string().min(32),
    AUTH_COOKIE_DOMAIN: z.string().optional(),
    RESEND_API_KEY: z.string().min(1),
    EMAIL_FROM: z.string().min(1),
    TRUSTED_ORIGINS: z.string().transform((v) => v.split(',').map((s) => s.trim()))
});

const parsed = envSchema.safeParse(process.env);
if (!parsed.success) {
    console.error('Invalid environment variables:', parsed.error.flatten().fieldErrors);
    process.exit(1);
}

const env = parsed.data;

export const config = Object.freeze({
    server: {
        port: env.PORT,
        nodeEnv: env.NODE_ENV
    },
    api: {
        baseUrl: env.API_BASE_URL
    },
    db: {
        uri: env.MONGODB_URI,
        collections: {
            workspaces: 'workspaces',
            workspaceMembers: 'workspace_members',
            onboardingStates: 'onboarding_states'
        }
    },
    redis: {
        url: env.REDIS_URL
    },
    auth: {
        secret: env.BETTER_AUTH_SECRET,
        cookieDomain: env.AUTH_COOKIE_DOMAIN || undefined
    },
    email: {
        from: env.EMAIL_FROM
    },
    web: {
        trustedOrigins: env.TRUSTED_ORIGINS
    },
    storage: {
        r2Endpoint: process.env.R2_ENDPOINT ?? '',
        r2AccessKeyId: process.env.R2_ACCESS_KEY_ID ?? '',
        r2SecretAccessKey: process.env.R2_SECRET_ACCESS_KEY ?? '',
        r2BucketName: process.env.R2_BUCKET_NAME ?? '',
        r2PublicUrl: process.env.R2_PUBLIC_URL ?? ''
    }
});

export type Config = typeof config;
