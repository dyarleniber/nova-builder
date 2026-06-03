import request from 'supertest';
import express from 'express';
import type { Request } from 'express';
import { createInMemoryDatabase, config, dropCollections } from '../db.js';
import type { Database, PostDocument, BrandKitDocument, StrategyDocument } from '../../../src/types.js';
import { postGenerateOnDemandFactory } from '../../../src/routes/postGenerateOnDemand.js';
import { postGenerateOnDemandVariantsFactory } from '../../../src/routes/postGenerateOnDemandVariants.js';
import type { TextGenerator } from '../../../src/infrastructure/ai/text/TextGenerator.js';
import type { ImageGenerator } from '../../../src/infrastructure/ai/image/ImageGenerator.js';

const createMockTextGenerator = (): TextGenerator => ({
    async generate(prompt) {
        const lower = prompt.toLowerCase();
        if (lower.includes('classify') || lower.includes('category')) return 'product';
        if (lower.includes('brand') || lower.includes('website') || lower.includes('analyze')) {
            return JSON.stringify({ businessName: 'Test Bakery', industry: 'Food' });
        }
        return JSON.stringify({
            caption: 'Check out our latest offering!',
            hashtags: ['smallbusiness', 'bakery'],
            imagePrompt: 'A delicious pastry on a wooden table'
        });
    }
});

const createMockImageGenerator = (): ImageGenerator => ({
    async generate(_prompt, _options) {
        return 'https://placehold.co/1080x1080';
    }
});

let db: Database;

beforeAll(async () => {
    db = await createInMemoryDatabase();
});

afterEach(async () => {
    await dropCollections(db);
});

afterAll(async () => {
    await db.disconnect();
});

const getCurrentDate = () => new Date('2024-01-01T00:00:00.000Z');
const logger = { debug: () => {}, info: () => {}, warn: () => {} } as never;

const createApp = (
    textGenerator: TextGenerator = createMockTextGenerator(),
    imageGenerator: ImageGenerator = createMockImageGenerator()
) => {
    const deps = { mongoClient: db.mongoClient, config, getCurrentDate, logger, textGenerator, imageGenerator };
    const postGenerateOnDemand = postGenerateOnDemandFactory(deps);
    const postGenerateOnDemandVariants = postGenerateOnDemandVariantsFactory(deps);

    const app = express();
    app.use(express.json());
    app.use((req: Request, _res, next) => {
        (req as Request & { workspaceId: string }).workspaceId = 'workspace-1';
        next();
    });
    app.post('/generate/on-demand', postGenerateOnDemand);
    app.post('/generate/on-demand/:draftId/variants', postGenerateOnDemandVariants);
    return app;
};

const seedBrandKit = async () => {
    const now = new Date('2024-01-01T00:00:00.000Z');
    const brandKit: Omit<BrandKitDocument, '_id'> = {
        id: 'bk-1',
        workspaceId: 'workspace-1',
        businessName: 'Test Bakery',
        industry: 'Food',
        description: 'A local bakery',
        primaryColor: '#FF6B35',
        secondaryColor: null,
        accentColor: null,
        logoUrl: null,
        fontFamily: null,
        visualStyle: null,
        tone: ['warm', 'friendly'],
        writingStyle: null,
        targetAudience: 'Locals',
        audienceAge: null,
        audienceLocation: null,
        competitors: [],
        guidelines: null,
        confidence: null,
        createdAt: now,
        updatedAt: now
    };
    await db.mongoClient().db().collection(config.db.collections.brandKits).insertOne(brandKit);
};

const seedStrategy = async () => {
    const now = new Date('2024-01-01T00:00:00.000Z');
    const strategy: Omit<StrategyDocument, '_id'> = {
        id: 'str-1',
        workspaceId: 'workspace-1',
        goals: ['awareness'],
        cadence: '3x_week',
        platforms: ['instagram'],
        pillars: [{ name: 'Education', description: 'Teach baking tips', percentage: 50 }],
        importantDates: [],
        targetAudience: null,
        createdAt: now,
        updatedAt: now
    };
    await db.mongoClient().db().collection(config.db.collections.strategies).insertOne(strategy);
};

describe('POST /generate/on-demand', () => {
    it('returns 400 for invalid payload', async () => {
        const res = await request(createApp()).post('/generate/on-demand').send({ type: 'unknown' });
        expect(res.status).toBe(400);
    });

    it('returns 400 when prompt text is missing for prompt type', async () => {
        const res = await request(createApp()).post('/generate/on-demand').send({ type: 'prompt' });
        expect(res.status).toBe(400);
    });

    it('generates draft posts for a prompt starting point', async () => {
        await seedBrandKit();
        await seedStrategy();

        const res = await request(createApp())
            .post('/generate/on-demand')
            .send({ type: 'prompt', text: 'Post about our new croissants', variantCount: 2 });

        expect(res.status).toBe(201);
        expect(Array.isArray(res.body)).toBe(true);
        expect(res.body).toHaveLength(2);
        expect(res.body.every((p: PostDocument) => p.status === 'draft')).toBe(true);
    });

    it('saves generated posts with draft status in the database', async () => {
        await seedBrandKit();
        await seedStrategy();

        const res = await request(createApp())
            .post('/generate/on-demand')
            .send({ type: 'prompt', text: 'Announce a weekend sale', variantCount: 1 });

        expect(res.status).toBe(201);
        const postId = res.body[0].id;

        const saved = await db
            .mongoClient()
            .db()
            .collection<PostDocument>(config.db.collections.posts)
            .findOne({ id: postId });

        expect(saved?.status).toBe('draft');
    });

    it('defaults to 3 variants when variantCount is not specified', async () => {
        await seedBrandKit();
        await seedStrategy();

        const res = await request(createApp())
            .post('/generate/on-demand')
            .send({ type: 'prompt', text: 'Post about our new location' });

        expect(res.status).toBe(201);
        expect(res.body).toHaveLength(3);
    });
});

describe('POST /generate/on-demand/:draftId/variants', () => {
    it('returns 404 when draft post does not exist', async () => {
        const res = await request(createApp()).post('/generate/on-demand/nonexistent/variants').send({});

        expect(res.status).toBe(404);
    });

    it('returns new variants based on an existing draft', async () => {
        await seedBrandKit();
        await seedStrategy();

        const now = new Date('2024-01-01T00:00:00.000Z');
        const draft: Omit<PostDocument, '_id'> = {
            id: 'draft-1',
            workspaceId: 'workspace-1',
            status: 'draft',
            caption: 'Original draft caption',
            hashtags: ['original'],
            imageUrl: null,
            imagePrompt: null,
            pillar: 'Education',
            scheduledAt: null,
            publishedAt: null,
            sharedAt: null,
            platform: 'instagram',
            generationJobId: 'on-demand',
            revisions: [],
            createdAt: now,
            updatedAt: now
        };
        await db.mongoClient().db().collection(config.db.collections.posts).insertOne(draft);

        const res = await request(createApp())
            .post('/generate/on-demand/draft-1/variants')
            .send({ feedbackNote: 'Make it shorter' });

        expect(res.status).toBe(201);
        expect(Array.isArray(res.body)).toBe(true);
        expect(res.body.length).toBeGreaterThan(0);
        expect(res.body.every((p: PostDocument) => p.status === 'draft')).toBe(true);
    });
});
