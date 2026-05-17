import 'dotenv/config';
import { connectDatabase, mongoClient } from './database.js';
import { connectCache, getRedisConnection } from './cache.js';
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
import { findBrandKitFactory } from './collections/findBrandKit.js';
import { findProductsFactory } from './collections/findProducts.js';
import { findAssetsFactory } from './collections/findAssets.js';
import { findAssetFactory } from './collections/findAsset.js';
import { updateAssetFactory } from './collections/updateAsset.js';
import { removeAssetFactory } from './collections/removeAsset.js';
import { sendWelcomeEmail } from './infrastructure/email/resendClient.js';
import { createR2Storage } from './infrastructure/storage/r2Storage.js';
import { createIngestionQueue, type IngestionQueue } from './infrastructure/queues/ingestionQueue.js';
import { createClassificationQueue, type ClassificationQueue } from './infrastructure/queues/classificationQueue.js';
import { createInMemoryQueue } from './infrastructure/mocks/inMemoryQueue.js';
import { createMockR2Storage } from './infrastructure/mocks/mockR2Storage.js';
import { createDevUploadsRouter } from './infrastructure/mocks/devUploadsRouter.js';
import { registerInlineWorkers } from './infrastructure/mocks/inlineWorkers.js';
import { getHealthFactory } from './routes/getHealth.js';
import { getMeFactory } from './routes/getMe.js';
import { patchMeFactory } from './routes/patchMe.js';
import { getOnboardingFactory } from './routes/getOnboarding.js';
import { patchOnboardingFactory } from './routes/patchOnboarding.js';
import { postIngestWebsiteFactory } from './routes/postIngestWebsite.js';
import { getIngestWebsiteJobFactory } from './routes/getIngestWebsiteJob.js';
import { postCompleteOnboardingFactory } from './routes/postCompleteOnboarding.js';
import { getBrandKitFactory } from './routes/getBrandKit.js';
import { patchBrandKitFactory } from './routes/patchBrandKit.js';
import { postBrandKitFromQuestionnaireFactory } from './routes/postBrandKitFromQuestionnaire.js';
import { patchBrandKitGuidelinesFactory } from './routes/patchBrandKitGuidelines.js';
import { getBrandKitProductsFactory } from './routes/getBrandKitProducts.js';
import { postBrandKitProductFactory } from './routes/postBrandKitProduct.js';
import { patchBrandKitProductFactory } from './routes/patchBrandKitProduct.js';
import { deleteBrandKitProductFactory } from './routes/deleteBrandKitProduct.js';
import { postAssetUploadUrlFactory } from './routes/postAssetUploadUrl.js';
import { postAssetConfirmFactory } from './routes/postAssetConfirm.js';
import { getAssetsFactory } from './routes/getAssets.js';
import { getAssetFactory } from './routes/getAsset.js';
import { patchAssetFactory } from './routes/patchAsset.js';
import { deleteAssetFactory } from './routes/deleteAsset.js';
import { postStrategyFromQuestionnaireFactory } from './routes/postStrategyFromQuestionnaire.js';

const start = async () => {
    await connectDatabase();
    await connectCache();

    const getCurrentDate = () => new Date();

    let r2Storage: ReturnType<typeof createR2Storage>;
    let ingestionQueue: IngestionQueue;
    let classificationQueue: ClassificationQueue;
    let devUploadsRouter: ReturnType<typeof createDevUploadsRouter> | undefined;

    if (config.devMocks) {
        logger.info('Running in dev mock mode — no Redis, R2, or external AI');
        r2Storage = createMockR2Storage() as ReturnType<typeof createR2Storage>;
        const inMemIngestionQueue = createInMemoryQueue<{ workspaceId: string; url: string }>('website-ingestion');
        const inMemClassificationQueue = createInMemoryQueue<{
            workspaceId: string;
            assetId: string;
            filename: string;
            mimeType: string;
        }>('asset-classification');
        registerInlineWorkers(mongoClient, inMemIngestionQueue, inMemClassificationQueue);
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        ingestionQueue = inMemIngestionQueue as any;
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        classificationQueue = inMemClassificationQueue as any;
        devUploadsRouter = createDevUploadsRouter();
    } else {
        const redis = getRedisConnection();
        r2Storage = createR2Storage(config.storage);
        ingestionQueue = createIngestionQueue(redis);
        classificationQueue = createClassificationQueue(redis);
    }

    const findWorkspaceByOwnerId = findWorkspaceByOwnerIdFactory({ mongoClient, config });
    const findOnboardingState = findOnboardingStateFactory({ mongoClient, config });
    const findBrandKit = findBrandKitFactory({ mongoClient, config });
    const findProducts = findProductsFactory({ mongoClient, config });
    const findAssets = findAssetsFactory({ mongoClient, config });
    const findAsset = findAssetFactory({ mongoClient, config });
    const updateAsset = updateAssetFactory({ mongoClient, config, getCurrentDate });
    const removeAsset = removeAssetFactory({ mongoClient, config, getCurrentDate });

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

    const getOnboarding = getOnboardingFactory({ findOnboardingState });
    const patchOnboarding = patchOnboardingFactory({ mongoClient, config, getCurrentDate });
    const postIngestWebsite = postIngestWebsiteFactory({ ingestionQueue });
    const getIngestWebsiteJob = getIngestWebsiteJobFactory({ ingestionQueue });
    const postCompleteOnboarding = postCompleteOnboardingFactory({ mongoClient, config, getCurrentDate });

    const getBrandKit = getBrandKitFactory({ findBrandKit });
    const patchBrandKit = patchBrandKitFactory({ mongoClient, config, getCurrentDate });
    const postBrandKitFromQuestionnaire = postBrandKitFromQuestionnaireFactory({ mongoClient, config, getCurrentDate });
    const patchBrandKitGuidelines = patchBrandKitGuidelinesFactory({ mongoClient, config, getCurrentDate });
    const getBrandKitProducts = getBrandKitProductsFactory({ findProducts });
    const postBrandKitProduct = postBrandKitProductFactory({ mongoClient, config, getCurrentDate });
    const patchBrandKitProduct = patchBrandKitProductFactory({ mongoClient, config, getCurrentDate });
    const deleteBrandKitProduct = deleteBrandKitProductFactory({ mongoClient, config });

    const postAssetUploadUrl = postAssetUploadUrlFactory({ mongoClient, config, getCurrentDate, r2Storage });
    const postAssetConfirm = postAssetConfirmFactory({
        mongoClient,
        config,
        getCurrentDate,
        r2Storage,
        classificationQueue
    });
    const getAssets = getAssetsFactory({ findAssets });
    const getAsset = getAssetFactory({ findAsset });
    const patchAsset = patchAssetFactory({ updateAsset });
    const deleteAsset = deleteAssetFactory({ removeAsset });

    const postStrategyFromQuestionnaire = postStrategyFromQuestionnaireFactory({ mongoClient, config, getCurrentDate });

    const app = createServer({
        getHealth,
        getMe,
        patchMe,
        requireAuth,
        requireWorkspace,
        errorHandler,
        getOnboarding,
        patchOnboarding,
        postIngestWebsite,
        getIngestWebsiteJob,
        postCompleteOnboarding,
        getBrandKit,
        patchBrandKit,
        postBrandKitFromQuestionnaire,
        patchBrandKitGuidelines,
        getBrandKitProducts,
        postBrandKitProduct,
        patchBrandKitProduct,
        deleteBrandKitProduct,
        postAssetUploadUrl,
        postAssetConfirm,
        getAssets,
        getAsset,
        patchAsset,
        deleteAsset,
        postStrategyFromQuestionnaire,
        devUploadsRouter
    });

    app.listen(config.server.port, () => {
        logger.info(`API server running on port ${config.server.port}`);
    });
};

start().catch((err) => {
    logger.error('Failed to start server', { err });
    process.exit(1);
});
