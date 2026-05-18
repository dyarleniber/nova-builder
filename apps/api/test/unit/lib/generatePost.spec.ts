import { jest } from '@jest/globals';
import { createInMemoryDatabase, config, dropCollections } from '../../integration/db.js';
import type { Database } from '../../../src/types.js';
import { generatePostFactory } from '../../../src/lib/generatePost.js';
import type { TextGenerator } from '../../../src/infrastructure/ai/text/TextGenerator.js';
import type { ImageGenerator } from '../../../src/infrastructure/ai/image/ImageGenerator.js';

let database: Database;

beforeAll(async () => {
    database = await createInMemoryDatabase();
});

afterEach(async () => {
    await dropCollections(database);
});

afterAll(async () => {
    await database.disconnect();
});

const mockTextGenerator: TextGenerator = {
    generate: jest.fn<TextGenerator['generate']>().mockResolvedValue(
        JSON.stringify({
            caption: 'Check out our amazing products today!',
            hashtags: ['smallbusiness', 'products'],
            imagePrompt: 'Bright product photo with clean background'
        })
    )
};

const mockImageGenerator: ImageGenerator = {
    generate: jest.fn<ImageGenerator['generate']>().mockResolvedValue('https://example.com/image.jpg')
};

const createDeps = () => ({
    mongoClient: database.mongoClient,
    config,
    getCurrentDate: () => new Date('2024-01-01T00:00:00.000Z'),
    logger: {
        info: jest.fn(),
        warn: jest.fn(),
        error: jest.fn(),
        debug: jest.fn()
    } as unknown as import('../../../src/types.js').Logger,
    textGenerator: mockTextGenerator,
    imageGenerator: mockImageGenerator
});

describe('generatePost', () => {
    it('creates a post with needs_approval status', async () => {
        const generatePost = generatePostFactory(createDeps());

        const post = await generatePost({
            workspaceId: 'ws-1',
            pillar: 'Education',
            platform: 'instagram',
            scheduledAt: new Date('2024-01-08T09:00:00.000Z'),
            generationJobId: 'job-1',
            brand: {
                businessName: 'Acme Coffee',
                industry: 'F&B',
                description: 'Great coffee',
                tone: ['warm'],
                writingStyle: null,
                targetAudience: 'Coffee lovers',
                guidelines: null
            },
            strategy: {
                goals: ['awareness'],
                platforms: ['instagram'],
                pillars: [{ name: 'Education', description: 'Teach', percentage: 50 }]
            },
            assets: []
        });

        expect(post.status).toBe('needs_approval');
        expect(post.workspaceId).toBe('ws-1');
        expect(post.caption).toBeTruthy();
        expect(post.revisions).toHaveLength(1);
        expect(post.revisions[0].editedBy).toBe('ai');
    });

    it('persists the post to the database', async () => {
        const generatePost = generatePostFactory(createDeps());

        const post = await generatePost({
            workspaceId: 'ws-1',
            pillar: 'Promotion',
            platform: 'instagram',
            scheduledAt: new Date('2024-01-09T09:00:00.000Z'),
            generationJobId: 'job-2',
            brand: {
                businessName: null,
                industry: null,
                description: null,
                tone: [],
                writingStyle: null,
                targetAudience: null,
                guidelines: null
            },
            strategy: { goals: [], platforms: [], pillars: [] },
            assets: []
        });

        const stored = await database
            .mongoClient()
            .db()
            .collection(config.db.collections.posts)
            .findOne({ id: post.id });

        expect(stored).toBeTruthy();
        expect(stored?.id).toBe(post.id);
    });

    it('continues without image when image generator fails', async () => {
        const failingImageGen: ImageGenerator = {
            generate: jest.fn<ImageGenerator['generate']>().mockRejectedValue(new Error('Image gen failed'))
        };
        const generatePost = generatePostFactory({ ...createDeps(), imageGenerator: failingImageGen });

        const post = await generatePost({
            workspaceId: 'ws-1',
            pillar: null,
            platform: 'instagram',
            scheduledAt: new Date('2024-01-10T09:00:00.000Z'),
            generationJobId: 'job-3',
            brand: {
                businessName: null,
                industry: null,
                description: null,
                tone: [],
                writingStyle: null,
                targetAudience: null,
                guidelines: null
            },
            strategy: { goals: [], platforms: [], pillars: [] },
            assets: []
        });

        expect(post.imageUrl).toBeNull();
        expect(post.status).toBe('needs_approval');
    });
});
