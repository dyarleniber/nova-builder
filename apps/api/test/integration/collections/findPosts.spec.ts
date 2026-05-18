import { createInMemoryDatabase, config, dropCollections } from '../db.js';
import type { Database, PostDocument } from '../../../src/types.js';
import { findPostsFactory } from '../../../src/collections/findPosts.js';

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

const createDependencies = () => ({ mongoClient: database.mongoClient, config });

const makePost = (overrides: Partial<PostDocument> = {}): Omit<PostDocument, '_id'> => {
    const now = new Date('2024-01-01T00:00:00.000Z');
    return {
        id: 'post-1',
        workspaceId: 'ws-1',
        status: 'needs_approval',
        caption: 'Test caption',
        hashtags: ['test'],
        imageUrl: null,
        imagePrompt: null,
        pillar: 'Education',
        scheduledAt: new Date('2024-01-08T09:00:00.000Z'),
        publishedAt: null,
        sharedAt: null,
        platform: 'instagram',
        generationJobId: 'job-1',
        revisions: [],
        createdAt: now,
        updatedAt: now,
        ...overrides
    };
};

describe('findPosts', () => {
    it('returns empty array when no posts exist', async () => {
        const findPosts = findPostsFactory(createDependencies());
        const result = await findPosts('ws-1');
        expect(result).toEqual([]);
    });

    it('returns all non-deleted posts for the workspace', async () => {
        await database
            .mongoClient()
            .db()
            .collection(config.db.collections.posts)
            .insertMany([makePost(), makePost({ id: 'post-2', caption: 'Second post' })]);

        const findPosts = findPostsFactory(createDependencies());
        const result = await findPosts('ws-1');

        expect(result).toHaveLength(2);
    });

    it('filters by status', async () => {
        await database
            .mongoClient()
            .db()
            .collection(config.db.collections.posts)
            .insertMany([makePost(), makePost({ id: 'post-2', status: 'approved' })]);

        const findPosts = findPostsFactory(createDependencies());
        const result = await findPosts('ws-1', { filter: { status: 'approved' } });

        expect(result).toHaveLength(1);
        expect(result[0].id).toBe('post-2');
    });

    it('filters by pillar', async () => {
        await database
            .mongoClient()
            .db()
            .collection(config.db.collections.posts)
            .insertMany([makePost(), makePost({ id: 'post-2', pillar: 'Promotion' })]);

        const findPosts = findPostsFactory(createDependencies());
        const result = await findPosts('ws-1', { filter: { pillar: 'Promotion' } });

        expect(result).toHaveLength(1);
        expect(result[0].id).toBe('post-2');
    });

    it('excludes deleted posts', async () => {
        await database
            .mongoClient()
            .db()
            .collection(config.db.collections.posts)
            .insertMany([makePost(), makePost({ id: 'post-2', status: 'deleted' })]);

        const findPosts = findPostsFactory(createDependencies());
        const result = await findPosts('ws-1');

        expect(result).toHaveLength(1);
        expect(result[0].id).toBe('post-1');
    });

    it('does not return posts from other workspaces', async () => {
        await database
            .mongoClient()
            .db()
            .collection(config.db.collections.posts)
            .insertOne(makePost({ workspaceId: 'ws-other' }));

        const findPosts = findPostsFactory(createDependencies());
        const result = await findPosts('ws-1');

        expect(result).toHaveLength(0);
    });
});
