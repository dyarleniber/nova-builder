import type { RequestHandler, Request } from 'express';
import type { MongoClient } from 'mongodb';
import type { Config, GetCurrentDate, PostDocument } from '../types.js';
import { BulkApproveSchema } from '@nova-builder/validators';
import type { InsertAuditLog } from '../collections/insertAuditLog.js';

interface Dependencies {
    mongoClient: () => MongoClient;
    config: Config;
    getCurrentDate: GetCurrentDate;
    insertAuditLog: InsertAuditLog;
}

type Factory = (deps: Dependencies) => RequestHandler;

export const postPostsBulkApproveFactory: Factory = ({ mongoClient, config, getCurrentDate, insertAuditLog }) => {
    return async (req: Request, res, next) => {
        try {
            const workspaceId = (req as Request & { workspaceId: string }).workspaceId;
            const result = BulkApproveSchema.safeParse(req.body);
            if (!result.success) {
                res.status(400).json({ error: { code: 'VALIDATION_ERROR', details: result.error.flatten() } });
                return;
            }

            const { postIds, dateFrom, dateTo } = result.data;
            const now = getCurrentDate();

            const filter: Record<string, unknown> = {
                workspaceId,
                status: 'needs_approval'
            };

            if (postIds) {
                filter['id'] = { $in: postIds };
            } else if (dateFrom && dateTo) {
                filter['scheduledAt'] = { $gte: new Date(dateFrom), $lte: new Date(dateTo) };
            }

            const posts = await mongoClient()
                .db()
                .collection<PostDocument>(config.db.collections.posts)
                .find(filter)
                .toArray();

            if (posts.length === 0) {
                res.json([]);
                return;
            }

            const ids = posts.map((p) => p.id);

            await mongoClient()
                .db()
                .collection<PostDocument>(config.db.collections.posts)
                .updateMany({ id: { $in: ids }, workspaceId }, { $set: { status: 'approved', updatedAt: now } });

            await Promise.all(
                posts.map((post) =>
                    insertAuditLog({
                        workspaceId,
                        entityType: 'post',
                        entityId: post.id,
                        action: 'bulk_approve',
                        before: { status: post.status },
                        after: { status: 'approved' },
                        performedBy: 'user'
                    })
                )
            );

            const updated = await mongoClient()
                .db()
                .collection<PostDocument>(config.db.collections.posts)
                .find({ id: { $in: ids }, workspaceId })
                .toArray();

            res.json(updated);
        } catch (err) {
            next(err);
        }
    };
};
