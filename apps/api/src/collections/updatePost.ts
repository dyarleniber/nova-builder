import type { MongoClient } from 'mongodb';
import type { Config, PostDocument, GetCurrentDate, PostStatus } from '../types.js';

interface Dependencies {
    mongoClient: () => MongoClient;
    config: Config;
    getCurrentDate: GetCurrentDate;
}

export type UpdatePostFields = Partial<
    Pick<
        PostDocument,
        | 'status'
        | 'caption'
        | 'hashtags'
        | 'imageUrl'
        | 'imagePrompt'
        | 'pillar'
        | 'scheduledAt'
        | 'publishedAt'
        | 'sharedAt'
        | 'revisions'
    >
>;

export type UpdatePost = (
    workspaceId: string,
    postId: string,
    fields: UpdatePostFields
) => Promise<PostDocument | null>;

type Factory = (deps: Dependencies) => UpdatePost;

export const updatePostFactory: Factory = ({ mongoClient, config, getCurrentDate }) => {
    return async (workspaceId, postId, fields) => {
        const now = getCurrentDate();
        const result = await mongoClient()
            .db()
            .collection<PostDocument>(config.db.collections.posts)
            .findOneAndUpdate(
                { id: postId, workspaceId, status: { $ne: 'deleted' as PostStatus } },
                { $set: { ...fields, updatedAt: now } },
                { returnDocument: 'after' }
            );
        return result as PostDocument | null;
    };
};
