import type { RequestHandler } from 'express';
import type { MongoClient } from 'mongodb';

interface Dependencies {
    mongoClient: () => MongoClient;
}

type Factory = (deps: Dependencies) => RequestHandler;

export const getHealthFactory: Factory = ({ mongoClient }) => {
    return async (_req, res) => {
        try {
            await mongoClient().db().command({ ping: 1 });
            res.json({ status: 'ok' });
        } catch {
            res.status(503).json({ status: 'error', error: 'Database unreachable' });
        }
    };
};
