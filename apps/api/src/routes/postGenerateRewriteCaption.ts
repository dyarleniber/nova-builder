import type { RequestHandler, Request } from 'express';
import type { MongoClient } from 'mongodb';
import type { Config, GetCurrentDate, PostDocument } from '../types.js';
import type { TextGenerator } from '../infrastructure/ai/text/TextGenerator.js';
import { RewriteCaptionSchema } from '@nova-builder/validators';
import { randomUUID } from 'crypto';

interface Dependencies {
    mongoClient: () => MongoClient;
    config: Config;
    getCurrentDate: GetCurrentDate;
    textGenerator: TextGenerator;
}

type Factory = (deps: Dependencies) => RequestHandler;

export const postGenerateRewriteCaptionFactory: Factory = ({ mongoClient, config, getCurrentDate, textGenerator }) => {
    return async (req: Request, res, next) => {
        try {
            const workspaceId = (req as Request & { workspaceId: string }).workspaceId;
            const result = RewriteCaptionSchema.safeParse(req.body);
            if (!result.success) {
                res.status(400).json({ error: { code: 'VALIDATION_ERROR', details: result.error.flatten() } });
                return;
            }
            const { postId, instruction } = result.data;

            const post = await mongoClient()
                .db()
                .collection<PostDocument>(config.db.collections.posts)
                .findOne({ id: postId, workspaceId, status: { $ne: 'deleted' } });

            if (!post) {
                res.status(404).json({ error: { code: 'NOT_FOUND' } });
                return;
            }

            const prompt = `Rewrite this Instagram caption according to the instruction.

Current caption: ${post.caption}
Current hashtags: ${post.hashtags.join(' ')}
Instruction: ${instruction}

Respond ONLY with valid JSON:
{
  "caption": "the rewritten caption",
  "hashtags": ["tag1", "tag2"]
}`;

            const raw = await textGenerator.generate(prompt, {
                systemPrompt:
                    'You are a social media copywriter. Rewrite the caption as instructed. Respond only with valid JSON.',
                maxTokens: 512
            });

            let newCaption = post.caption;
            let newHashtags = post.hashtags;
            try {
                const match = raw.match(/\{[\s\S]*\}/);
                if (match) {
                    const parsed = JSON.parse(match[0]) as { caption: string; hashtags: string[] };
                    newCaption = parsed.caption ?? post.caption;
                    newHashtags = parsed.hashtags ?? post.hashtags;
                }
            } catch {
                // fall back to original
            }

            const now = getCurrentDate();
            const revision = {
                id: randomUUID(),
                caption: newCaption,
                hashtags: newHashtags,
                editedAt: now,
                editedBy: 'ai' as const
            };

            const updated = await mongoClient()
                .db()
                .collection<PostDocument>(config.db.collections.posts)
                .findOneAndUpdate(
                    { id: postId, workspaceId },
                    {
                        $set: { caption: newCaption, hashtags: newHashtags, updatedAt: now },
                        $push: { revisions: revision }
                    },
                    { returnDocument: 'after' }
                );

            res.json(updated);
        } catch (err) {
            next(err);
        }
    };
};
