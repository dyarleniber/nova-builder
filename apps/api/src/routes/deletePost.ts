import type { RequestHandler, Request } from 'express';
import type { RemovePost } from '../collections/removePost.js';
import type { InsertAuditLog } from '../collections/insertAuditLog.js';

interface Dependencies {
    removePost: RemovePost;
    insertAuditLog: InsertAuditLog;
}

type Factory = (deps: Dependencies) => RequestHandler;

export const deletePostFactory: Factory = ({ removePost, insertAuditLog }) => {
    return async (req: Request, res, next) => {
        try {
            const workspaceId = (req as Request & { workspaceId: string }).workspaceId;
            const postId = String(req.params.postId);
            const deleted = await removePost(workspaceId, postId);
            if (!deleted) {
                res.status(404).json({ error: { code: 'NOT_FOUND' } });
                return;
            }
            await insertAuditLog({
                workspaceId,
                entityType: 'post',
                entityId: postId,
                action: 'delete',
                performedBy: 'user'
            });
            res.status(204).send();
        } catch (err) {
            next(err);
        }
    };
};
