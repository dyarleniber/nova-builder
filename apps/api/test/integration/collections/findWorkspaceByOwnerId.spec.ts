import { createInMemoryDatabase, config, dropCollections } from '../db.js';
import type { Database, WorkspaceDocument } from '../../../src/types.js';
import { findWorkspaceByOwnerIdFactory } from '../../../src/collections/findWorkspaceByOwnerId.js';

let database: Database;

beforeAll(async () => {
    database = await createInMemoryDatabase();
});

afterEach(async () => {
    await dropCollections(database);
});

afterAll(async () => {
    await database.disconnect();
});

const createDependencies = () => ({
    mongoClient: database.mongoClient,
    config
});

describe('findWorkspaceByOwnerId', () => {
    it('returns null when no workspace exists for the given owner', async () => {
        const findWorkspaceByOwnerId = findWorkspaceByOwnerIdFactory(createDependencies());

        const result = await findWorkspaceByOwnerId('unknown-user-id');

        expect(result).toBeNull();
    });

    it('returns the workspace document for the given owner', async () => {
        const { mongoClient } = database;
        const now = new Date('2024-01-01T00:00:00.000Z');
        const workspace: Omit<WorkspaceDocument, '_id'> = {
            id: 'ws-1',
            name: "alice's workspace",
            ownerId: 'user-alice',
            settings: {},
            createdAt: now,
            updatedAt: now
        };

        await mongoClient().db().collection<WorkspaceDocument>(config.db.collections.workspaces).insertOne(workspace);

        const findWorkspaceByOwnerId = findWorkspaceByOwnerIdFactory(createDependencies());
        const result = await findWorkspaceByOwnerId('user-alice');

        expect(result).toEqual(
            expect.objectContaining({
                id: 'ws-1',
                name: "alice's workspace",
                ownerId: 'user-alice'
            })
        );
    });
});
