import { randomUUID } from 'crypto';
import type { MongoClient } from 'mongodb';
import type { Config, GetCurrentDate } from '../types.js';

interface Dependencies {
    mongoClient: () => MongoClient;
    config: Config;
    getCurrentDate: GetCurrentDate;
}

export interface InsertAuditLogData {
    workspaceId: string;
    entityType: 'post';
    entityId: string;
    action: string;
    before?: Record<string, unknown> | null;
    after?: Record<string, unknown> | null;
    performedBy: 'user' | 'system';
}

export type InsertAuditLog = (data: InsertAuditLogData) => Promise<void>;

type Factory = (deps: Dependencies) => InsertAuditLog;

export const insertAuditLogFactory: Factory = ({ mongoClient, config, getCurrentDate }) => {
    return async ({ workspaceId, entityType, entityId, action, before = null, after = null, performedBy }) => {
        const doc = {
            id: randomUUID(),
            workspaceId,
            entityType,
            entityId,
            action,
            before,
            after,
            performedBy,
            performedAt: getCurrentDate()
        };
        await mongoClient().db().collection(config.db.collections.auditLogs).insertOne(doc);
    };
};
