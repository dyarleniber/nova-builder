import type { RequestHandler, Request } from 'express';
import type { UpdatePost } from '../collections/updatePost.js';
import type { InsertAuditLog } from '../collections/insertAuditLog.js';
import type { FindPost } from '../collections/findPost.js';
import type { PostStatus } from '../types.js';
import { PostStatusActionSchema } from '@nova-builder/validators';

const ACTION_TO_STATUS: Record<string, PostStatus> = {
    approve: 'approved',
    reject: 'draft',
    draft: 'draft',
    unschedule: 'approved'
};

interface Dependencies {
    findPost: FindPost;
    updatePost: UpdatePost;
    insertAuditLog: InsertAuditLog;
}

type Factory = (deps: Dependencies) => RequestHandler;

export const postPostStatusFactory: Factory = ({ findPost, updatePost, insertAuditLog }) => {
    return async (req: Request, res, next) => {
        try {
            const workspaceId = (req as Request & { workspaceId: string }).workspaceId;
            const postId = String(req.params.postId);
            const result = PostStatusActionSchema.safeParse(req.body);
            if (!result.success) {
                res.status(400).json({ error: { code: 'VALIDATION_ERROR', details: result.error.flatten() } });
                return;
            }
            const { action } = result.data;
            const post = await findPost(workspaceId, postId);
            if (!post) {
                res.status(404).json({ error: { code: 'NOT_FOUND' } });
                return;
            }
            const newStatus = ACTION_TO_STATUS[action];
            const fields: Parameters<UpdatePost>[2] = { status: newStatus };
            if (action === 'unschedule') {
                fields.scheduledAt = null;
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
                action: `status:${action}`,
                before: { status: post.status },
                after: { status: newStatus },
                performedBy: 'user'
            });

            res.json(updated);
        } catch (err) {
            next(err);
        }
    };
};
