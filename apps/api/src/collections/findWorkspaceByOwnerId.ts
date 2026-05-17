import type { MongoClient } from 'mongodb';
import type { Config, WorkspaceDocument } from '../types.js';

export interface Dependencies {
    mongoClient: () => MongoClient;
    config: Config;
}

export type FindWorkspaceByOwnerId = (ownerId: string) => Promise<WorkspaceDocument | null>;

type Factory = (deps: Dependencies) => FindWorkspaceByOwnerId;

export const findWorkspaceByOwnerIdFactory: Factory = ({ mongoClient, config }) => {
    return async (ownerId) => {
        return mongoClient()
            .db()
            .collection<WorkspaceDocument>(config.db.collections.workspaces)
            .findOne({ ownerId }) as Promise<WorkspaceDocument | null>;
    };
};
