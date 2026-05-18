import type { RequestHandler, Request } from 'express';
import type { FindPost } from '../collections/findPost.js';

interface Dependencies {
    findPost: FindPost;
}

type Factory = (deps: Dependencies) => RequestHandler;

export const getPostFactory: Factory = ({ findPost }) => {
    return async (req: Request, res, next) => {
        try {
            const workspaceId = (req as Request & { workspaceId: string }).workspaceId;
            const postId = String(req.params.postId);
            const post = await findPost(workspaceId, postId);
            if (!post) {
                res.status(404).json({ error: { code: 'NOT_FOUND' } });
                return;
            }
            res.json(post);
        } catch (err) {
            next(err);
        }
    };
};
