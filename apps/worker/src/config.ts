import 'dotenv/config';
import { z } from 'zod';

const envSchema = z.object({
    NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
    REDIS_URL: z.string().min(1),
    MONGODB_URI: z.string().min(1),
    R2_ENDPOINT: z.string().min(1),
    R2_ACCESS_KEY_ID: z.string().min(1),
    R2_SECRET_ACCESS_KEY: z.string().min(1),
    R2_BUCKET_NAME: z.string().default('nova-builder'),
    R2_PUBLIC_URL: z.string().min(1),
    GEMINI_API_KEY: z.string().min(1)
});

const parsed = envSchema.safeParse(process.env);
if (!parsed.success) {
    console.error('Invalid environment variables:', parsed.error.flatten().fieldErrors);
    process.exit(1);
}

const env = parsed.data;

export const config = Object.freeze({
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
        geminiApiKey: env.GEMINI_API_KEY
    }
});
