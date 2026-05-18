import { z } from 'zod';

const envSchema = z.object({
    PORT: z.coerce.number().default(3001),
    NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
    USE_MOCK_INTEGRATIONS: z
        .string()
        .optional()
        .transform((v) => v === 'true' || v === '1'),
    API_BASE_URL: z.string().url(),
    MONGODB_URI: z.string().default(''),
    REDIS_URL: z.string().default(''),
    BETTER_AUTH_SECRET: z.string().min(32),
    AUTH_COOKIE_DOMAIN: z.string().optional(),
    RESEND_API_KEY: z.string().default(''),
    EMAIL_FROM: z.string().default('Nova Builder <noreply@example.com>'),
    TRUSTED_ORIGINS: z.string().transform((v) => v.split(',').map((s) => s.trim())),
    R2_ENDPOINT: z.string().default(''),
    R2_ACCESS_KEY_ID: z.string().default(''),
    R2_SECRET_ACCESS_KEY: z.string().default(''),
    R2_BUCKET_NAME: z.string().default('nova-builder'),
    R2_PUBLIC_URL: z.string().default(''),
    VERTEX_PROJECT_ID: z.string().default(''),
    VERTEX_LOCATION: z.string().default('us-central1')
});

const parsed = envSchema.safeParse(process.env);
if (!parsed.success) {
    console.error('Invalid environment variables:', parsed.error.flatten().fieldErrors);
    process.exit(1);
}

const env = parsed.data;

if (!env.USE_MOCK_INTEGRATIONS) {
    const realRequired = ['MONGODB_URI', 'REDIS_URL', 'RESEND_API_KEY', 'EMAIL_FROM'] as const;
    const missing = realRequired.filter((k) => !process.env[k]);
    if (missing.length > 0) {
        console.error('Missing required environment variables (set USE_MOCK_INTEGRATIONS=true to skip):', missing);
        process.exit(1);
    }
}

export const config = Object.freeze({
    devMocks: env.USE_MOCK_INTEGRATIONS,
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
            onboardingStates: 'onboarding_states',
            brandKits: 'brand_kits',
            products: 'products',
            assets: 'assets',
            strategies: 'strategies',
            posts: 'posts',
            postRevisions: 'post_revisions',
            auditLogs: 'audit_logs',
            templates: 'templates',
            generationFeedback: 'generation_feedback',
            notifications: 'notifications',
            feedback: 'feedback'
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
        r2Endpoint: env.R2_ENDPOINT,
        r2AccessKeyId: env.R2_ACCESS_KEY_ID,
        r2SecretAccessKey: env.R2_SECRET_ACCESS_KEY,
        r2BucketName: env.R2_BUCKET_NAME,
        r2PublicUrl: env.R2_PUBLIC_URL
    },
    ai: {
        vertexProjectId: env.VERTEX_PROJECT_ID,
        vertexLocation: env.VERTEX_LOCATION
    }
});

export type Config = typeof config;
