import type { RequestHandler, Request } from 'express';
import type { UpdatePost } from '../collections/updatePost.js';
import type { InsertAuditLog } from '../collections/insertAuditLog.js';
import type { FindPost } from '../collections/findPost.js';
import { PatchPostSchema } from '@nova-builder/validators';
import { randomUUID } from 'crypto';

interface Dependencies {
    findPost: FindPost;
    updatePost: UpdatePost;
    insertAuditLog: InsertAuditLog;
}

type Factory = (deps: Dependencies) => RequestHandler;

export const patchPostFactory: Factory = ({ findPost, updatePost, insertAuditLog }) => {
    return async (req: Request, res, next) => {
        try {
            const workspaceId = (req as Request & { workspaceId: string }).workspaceId;
            const postId = String(req.params.postId);
            const result = PatchPostSchema.safeParse(req.body);
            if (!result.success) {
                res.status(400).json({ error: { code: 'VALIDATION_ERROR', details: result.error.flatten() } });
                return;
            }
            const before = await findPost(workspaceId, postId);
            if (!before) {
                res.status(404).json({ error: { code: 'NOT_FOUND' } });
                return;
            }
            const data = result.data;
            const fields: Parameters<UpdatePost>[2] = {
                ...(data.caption !== undefined && { caption: data.caption }),
                ...(data.hashtags !== undefined && { hashtags: data.hashtags }),
                ...(data.imageUrl !== undefined && { imageUrl: data.imageUrl ?? null }),
                ...(data.pillar !== undefined && { pillar: data.pillar ?? null }),
                ...(data.scheduledAt !== undefined && {
                    scheduledAt: data.scheduledAt ? new Date(data.scheduledAt) : null
                })
            };

            if (data.caption !== undefined) {
                const revision = {
                    id: randomUUID(),
                    caption: data.caption,
                    hashtags: data.hashtags ?? before.hashtags,
                    editedAt: new Date(),
                    editedBy: 'user' as const
                };
                fields.revisions = [...before.revisions, revision];
            }

            const updated = await updatePost(workspaceId, postId, fields);
            if (!updated) {
                res.status(404).json({ error: { code: 'NOT_FOUND' } });
                return;
            }

            await insertAuditLog({
                workspaceId,
                entityType: 'post',
                entityId: postId,
                action: 'patch',
                before: { caption: before.caption, hashtags: before.hashtags },
                after: { caption: updated.caption, hashtags: updated.hashtags },
                performedBy: 'user'
            });

            res.json(updated);
        } catch (err) {
            next(err);
        }
    };
};
