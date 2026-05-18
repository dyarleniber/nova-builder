import type { RequestHandler, Request } from 'express';
import type { FindPosts } from '../collections/findPosts.js';
import type { PostStatus } from '../types.js';

interface Dependencies {
    findPosts: FindPosts;
}

type Factory = (deps: Dependencies) => RequestHandler;

export const getPostsFactory: Factory = ({ findPosts }) => {
    return async (req: Request, res, next) => {
        try {
            const workspaceId = (req as Request & { workspaceId: string }).workspaceId;
            const { status, pillar, after, before, limit, skip } = req.query as Record<string, string | undefined>;

            const posts = await findPosts(workspaceId, {
                filter: {
                    status: status as PostStatus | undefined,
                    pillar,
                    after: after ? new Date(after) : undefined,
                    before: before ? new Date(before) : undefined
                },
                limit: limit ? parseInt(limit, 10) : undefined,
                skip: skip ? parseInt(skip, 10) : undefined
            });

            res.json(posts);
        } catch (err) {
            next(err);
        }
    };
};
