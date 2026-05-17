import express, { type Express, type RequestHandler, type ErrorRequestHandler } from 'express';
import { toNodeHandler } from 'better-auth/node';
import { getAuth } from './auth.js';
import { apiRateLimiter } from './infrastructure/middleware/rateLimiter.js';

export interface ServerDeps {
    getHealth: RequestHandler;
    getMe: RequestHandler;
    patchMe: RequestHandler;
    requireAuth: RequestHandler;
    requireWorkspace: RequestHandler;
    errorHandler: ErrorRequestHandler;
}

export const createServer = (deps: ServerDeps): Express => {
    const app = express();

    app.all('/api/auth/*splat', toNodeHandler(getAuth()));

    app.use(express.json({ limit: '10mb' }));
    app.use(express.urlencoded({ extended: true }));
    app.use(apiRateLimiter);

    app.get('/health', deps.getHealth);
    app.get('/me', deps.requireAuth, deps.getMe);
    app.patch('/me', deps.requireAuth, deps.requireWorkspace, deps.patchMe);

    app.use(deps.errorHandler);

    return app;
};
