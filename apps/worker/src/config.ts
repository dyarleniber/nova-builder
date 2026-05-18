import 'dotenv/config';
import { z } from 'zod';

const envSchema = z.object({
    NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
    USE_MOCK_INTEGRATIONS: z
        .string()
        .optional()
        .transform((v) => v === 'true' || v === '1'),
    REDIS_URL: z.string().default(''),
    MONGODB_URI: z.string().default(''),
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
    const realRequired = [
        'REDIS_URL',
        'MONGODB_URI',
        'R2_ENDPOINT',
        'R2_ACCESS_KEY_ID',
        'R2_SECRET_ACCESS_KEY',
        'VERTEX_PROJECT_ID'
    ] as const;
    const missing = realRequired.filter((k) => !process.env[k]);
    if (missing.length > 0) {
        console.error('Missing required environment variables (set USE_MOCK_INTEGRATIONS=true to skip):', missing);
        process.exit(1);
    }
}

export const config = Object.freeze({
    devMocks: env.USE_MOCK_INTEGRATIONS,
    nodeEnv: env.NODE_ENV,
    redis: { url: env.REDIS_URL },
    db: {
        uri: env.MONGODB_URI,
        collections: {
            brandKits: 'brand_kits',
            assets: 'assets',
            onboardingStates: 'onboarding_states',
            strategies: 'strategies',
            posts: 'posts'
        }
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
