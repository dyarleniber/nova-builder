import type { RequestHandler, Request } from 'express';
import type { UpdatePost } from '../collections/updatePost.js';
import type { InsertAuditLog } from '../collections/insertAuditLog.js';
import type { FindPost } from '../collections/findPost.js';
import type { GetCurrentDate } from '../types.js';

interface Dependencies {
    findPost: FindPost;
    updatePost: UpdatePost;
    insertAuditLog: InsertAuditLog;
    getCurrentDate: GetCurrentDate;
}

type Factory = (deps: Dependencies) => RequestHandler;

export const postPostMarkSharedFactory: Factory = ({ findPost, updatePost, insertAuditLog, getCurrentDate }) => {
    return async (req: Request, res, next) => {
        try {
            const workspaceId = (req as Request & { workspaceId: string }).workspaceId;
            const postId = String(req.params.postId);
            const post = await findPost(workspaceId, postId);
            if (!post) {
                res.status(404).json({ error: { code: 'NOT_FOUND' } });
                return;
            }
            const now = getCurrentDate();
            const updated = await updatePost(workspaceId, postId, {
                status: 'published',
                sharedAt: now,
                publishedAt: now
            });
            await insertAuditLog({
                workspaceId,
                entityType: 'post',
                entityId: postId,
                action: 'mark-shared',
                before: { status: post.status },
                after: { status: 'published', sharedAt: now },
                performedBy: 'user'
            });
            res.json(updated);
        } catch (err) {
            next(err);
        }
    };
};
