import type { RequestHandler, Request } from 'express';
import type { MongoClient } from 'mongodb';
import type { Config, GetCurrentDate, PostDocument } from '../types.js';
import type { ImageGenerator } from '../infrastructure/ai/image/ImageGenerator.js';
import { GenerateImageSchema } from '@nova-builder/validators';

interface Dependencies {
    mongoClient: () => MongoClient;
    config: Config;
    getCurrentDate: GetCurrentDate;
    imageGenerator: ImageGenerator;
}

type Factory = (deps: Dependencies) => RequestHandler;

export const postGenerateImageFactory: Factory = ({ mongoClient, config, getCurrentDate, imageGenerator }) => {
    return async (req: Request, res, next) => {
        try {
            const workspaceId = (req as Request & { workspaceId: string }).workspaceId;
            const result = GenerateImageSchema.safeParse(req.body);
            if (!result.success) {
                res.status(400).json({ error: { code: 'VALIDATION_ERROR', details: result.error.flatten() } });
                return;
            }
            const { postId, prompt: customPrompt } = result.data;

            const post = await mongoClient()
                .db()
                .collection<PostDocument>(config.db.collections.posts)
                .findOne({ id: postId, workspaceId, status: { $ne: 'deleted' } });

            if (!post) {
                res.status(404).json({ error: { code: 'NOT_FOUND' } });
                return;
            }

            const imagePrompt = customPrompt ?? post.imagePrompt ?? post.caption.slice(0, 200);
            const imageUrl = await imageGenerator.generate(imagePrompt, { width: 1080, height: 1080 });

            const now = getCurrentDate();
            const updated = await mongoClient()
                .db()
                .collection<PostDocument>(config.db.collections.posts)
                .findOneAndUpdate(
                    { id: postId, workspaceId },
                    { $set: { imageUrl, imagePrompt, updatedAt: now } },
                    { returnDocument: 'after' }
                );

            res.json(updated);
        } catch (err) {
            next(err);
        }
    };
};
