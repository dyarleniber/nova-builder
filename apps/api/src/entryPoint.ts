import 'dotenv/config';
import { connectDatabase, mongoClient } from './database.js';
import { connectCache } from './cache.js';
import { createServer } from './server.js';
import { config } from './config.js';
import { logger } from './logger.js';
import { initAuth } from './auth.js';
import { requireAuth } from './infrastructure/auth/requireAuth.js';
import { requireWorkspaceFactory } from './infrastructure/auth/requireWorkspace.js';
import { errorHandlerFactory } from './infrastructure/middleware/errorHandler.js';
import { bootstrapWorkspaceForUserFactory } from './lib/bootstrapWorkspaceForUser.js';
import { findWorkspaceByOwnerIdFactory } from './collections/findWorkspaceByOwnerId.js';
import { findOnboardingStateFactory } from './collections/findOnboardingState.js';
import { sendWelcomeEmail } from './infrastructure/email/resendClient.js';
import { getHealthFactory } from './routes/getHealth.js';
import { getMeFactory } from './routes/getMe.js';
import { patchMeFactory } from './routes/patchMe.js';

const start = async () => {
    await connectDatabase();
    await connectCache();

    const getCurrentDate = () => new Date();

    const findWorkspaceByOwnerId = findWorkspaceByOwnerIdFactory({ mongoClient, config });
    const findOnboardingState = findOnboardingStateFactory({ mongoClient, config });
    const bootstrapWorkspaceForUser = bootstrapWorkspaceForUserFactory({
        mongoClient,
        config,
        logger,
        getCurrentDate,
        sendWelcomeEmail
    });

    initAuth({ bootstrapWorkspaceForUser });

    const requireWorkspace = requireWorkspaceFactory({ mongoClient, config, logger });
    const errorHandler = errorHandlerFactory(logger);

    const getHealth = getHealthFactory({ mongoClient });
    const getMe = getMeFactory({
        mongoClient,
        config,
        getCurrentDate,
        findWorkspaceByOwnerId,
        findOnboardingState,
        bootstrapWorkspaceForUser
    });
    const patchMe = patchMeFactory();

    const app = createServer({
        getHealth,
        getMe,
        patchMe,
        requireAuth,
        requireWorkspace,
        errorHandler
    });

    app.listen(config.server.port, () => {
        logger.info(`API server running on port ${config.server.port}`);
    });
};

start().catch((err) => {
    logger.error('Failed to start server', { err });
    process.exit(1);
});
