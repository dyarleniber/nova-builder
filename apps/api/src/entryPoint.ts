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
import { findStrategyFactory } from './collections/findStrategy.js';
import { findPostsFactory } from './collections/findPosts.js';
import { findPostFactory } from './collections/findPost.js';
import { updatePostFactory } from './collections/updatePost.js';
import { removePostFactory } from './collections/removePost.js';
import { insertAuditLogFactory } from './collections/insertAuditLog.js';
import { sendWelcomeEmail } from './infrastructure/email/resendClient.js';
import { createR2Storage } from './infrastructure/storage/r2Storage.js';
import { createIngestionQueue, type IngestionQueue } from './infrastructure/queues/ingestionQueue.js';
import { createClassificationQueue, type ClassificationQueue } from './infrastructure/queues/classificationQueue.js';
import { createGenerationQueue, type GenerationQueue } from './infrastructure/queues/generationQueue.js';
import { createTextGenerator } from './infrastructure/ai/text/createTextGenerator.js';
import { createImageGenerator } from './infrastructure/ai/image/createImageGenerator.js';
import { createInMemoryQueue } from './infrastructure/mocks/inMemoryQueue.js';
import { createMockR2Storage } from './infrastructure/mocks/mockR2Storage.js';
import { createMockImageGenerator } from './infrastructure/mocks/mockImageGenerator.js';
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
import { getStrategyFactory } from './routes/getStrategy.js';
import { patchStrategyFactory } from './routes/patchStrategy.js';
import { postGenerateInitialWeekFactory } from './routes/postGenerateInitialWeek.js';
import { postGenerateRegenerateWeekFactory } from './routes/postGenerateRegenerateWeek.js';
import { postGeneratePreviewFactory } from './routes/postGeneratePreview.js';
import { postGenerateRewriteCaptionFactory } from './routes/postGenerateRewriteCaption.js';
import { postGenerateImageFactory } from './routes/postGenerateImage.js';
import { getGenerationJobFactory } from './routes/getGenerationJob.js';
import { getPostsFactory } from './routes/getPosts.js';
import { getPostFactory } from './routes/getPost.js';
import { patchPostFactory } from './routes/patchPost.js';
import { postPostStatusFactory } from './routes/postPostStatus.js';
import { deletePostFactory } from './routes/deletePost.js';
import { postPostMarkSharedFactory } from './routes/postPostMarkShared.js';
import { postPostsBulkApproveFactory } from './routes/postPostsBulkApprove.js';
import { postGenerateOnDemandFactory } from './routes/postGenerateOnDemand.js';
import { postGenerateOnDemandVariantsFactory } from './routes/postGenerateOnDemandVariants.js';
import { postGenerateFeedbackFactory } from './routes/postGenerateFeedback.js';
import { getTemplatesFactory } from './routes/getTemplates.js';
import { getTemplateFactory } from './routes/getTemplate.js';
import { getStrategyImportantDatesFactory } from './routes/getStrategyImportantDates.js';
import { postStrategyImportantDateFactory } from './routes/postStrategyImportantDate.js';
import { patchStrategyImportantDateFactory } from './routes/patchStrategyImportantDate.js';
import { deleteStrategyImportantDateFactory } from './routes/deleteStrategyImportantDate.js';
import { getNotificationsFactory } from './routes/getNotifications.js';
import { postNotificationsMarkReadFactory } from './routes/postNotificationsMarkRead.js';
import { getNotificationPreferencesFactory } from './routes/getNotificationPreferences.js';
import { patchNotificationPreferencesFactory } from './routes/patchNotificationPreferences.js';
import { postFeedbackFactory } from './routes/postFeedback.js';
import { getWorkersHealthFactory } from './routes/getWorkersHealth.js';
import { getAuth } from './auth.js';
import { seedTemplates } from './lib/seedTemplates.js';
import type { GenerationJobData } from './infrastructure/queues/generationQueue.js';

const start = async () => {
    await connectDatabase();
    await connectCache();

    const getCurrentDate = () => new Date();

    let r2Storage: ReturnType<typeof createR2Storage>;
    let ingestionQueue: IngestionQueue;
    let classificationQueue: ClassificationQueue;
    let generationQueue: GenerationQueue;
    let devUploadsRouter: ReturnType<typeof createDevUploadsRouter> | undefined;

    const textGenerator = createTextGenerator({
        tier: 'quality',
        projectId: config.ai.vertexProjectId,
        location: config.ai.vertexLocation
    });
    let imageGenerator: ReturnType<typeof createImageGenerator>;

    if (config.devMocks) {
        logger.info('Running in dev mock mode — no Redis, R2, or external AI');
        r2Storage = createMockR2Storage() as ReturnType<typeof createR2Storage>;
        imageGenerator = createMockImageGenerator() as ReturnType<typeof createImageGenerator>;
        const inMemIngestionQueue = createInMemoryQueue<{ workspaceId: string; url: string }>('website-ingestion');
        const inMemClassificationQueue = createInMemoryQueue<{
            workspaceId: string;
            assetId: string;
            filename: string;
            mimeType: string;
        }>('asset-classification');
        const inMemGenerationQueue = createInMemoryQueue<GenerationJobData>('post-generation');
        registerInlineWorkers(
            mongoClient,
            inMemIngestionQueue,
            inMemClassificationQueue,
            inMemGenerationQueue,
            imageGenerator
        );
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        ingestionQueue = inMemIngestionQueue as any;
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        classificationQueue = inMemClassificationQueue as any;
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        generationQueue = inMemGenerationQueue as any;
        devUploadsRouter = createDevUploadsRouter();
    } else {
        const redis = getRedisConnection();
        r2Storage = createR2Storage(config.storage);
        imageGenerator = createImageGenerator({
            projectId: config.ai.vertexProjectId,
            location: config.ai.vertexLocation
        });
        ingestionQueue = createIngestionQueue(redis);
        classificationQueue = createClassificationQueue(redis);
        generationQueue = createGenerationQueue(redis);
    }

    const findWorkspaceByOwnerId = findWorkspaceByOwnerIdFactory({ mongoClient, config });
    const findOnboardingState = findOnboardingStateFactory({ mongoClient, config });
    const findBrandKit = findBrandKitFactory({ mongoClient, config });
    const findProducts = findProductsFactory({ mongoClient, config });
    const findAssets = findAssetsFactory({ mongoClient, config });
    const findAsset = findAssetFactory({ mongoClient, config });
    const updateAsset = updateAssetFactory({ mongoClient, config, getCurrentDate });
    const removeAsset = removeAssetFactory({ mongoClient, config, getCurrentDate });
    const findStrategy = findStrategyFactory({ mongoClient, config });
    const findPosts = findPostsFactory({ mongoClient, config });
    const findPost = findPostFactory({ mongoClient, config });
    const updatePost = updatePostFactory({ mongoClient, config, getCurrentDate });
    const removePost = removePostFactory({ mongoClient, config, getCurrentDate });
    const insertAuditLog = insertAuditLogFactory({ mongoClient, config, getCurrentDate });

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
    const getStrategy = getStrategyFactory({ findStrategy });
    const patchStrategy = patchStrategyFactory({ mongoClient, config, getCurrentDate });

    const postGenerateInitialWeek = postGenerateInitialWeekFactory({ generationQueue });
    const postGenerateRegenerateWeek = postGenerateRegenerateWeekFactory({ generationQueue });
    const postGeneratePreview = postGeneratePreviewFactory({
        mongoClient,
        config,
        getCurrentDate,
        logger,
        textGenerator,
        imageGenerator
    });
    const postGenerateRewriteCaption = postGenerateRewriteCaptionFactory({
        mongoClient,
        config,
        getCurrentDate,
        textGenerator
    });
    const postGenerateImage = postGenerateImageFactory({ mongoClient, config, getCurrentDate, imageGenerator });
    const getGenerationJob = getGenerationJobFactory({ generationQueue });

    const getPosts = getPostsFactory({ findPosts });
    const getPost = getPostFactory({ findPost });
    const patchPost = patchPostFactory({ findPost, updatePost, insertAuditLog });
    const postPostStatus = postPostStatusFactory({ findPost, updatePost, insertAuditLog });
    const deletePost = deletePostFactory({ removePost, insertAuditLog });
    const postPostMarkShared = postPostMarkSharedFactory({ findPost, updatePost, insertAuditLog, getCurrentDate });
    const postPostsBulkApprove = postPostsBulkApproveFactory({ mongoClient, config, getCurrentDate, insertAuditLog });

    const postGenerateOnDemand = postGenerateOnDemandFactory({
        mongoClient,
        config,
        getCurrentDate,
        logger,
        textGenerator,
        imageGenerator
    });
    const postGenerateOnDemandVariants = postGenerateOnDemandVariantsFactory({
        mongoClient,
        config,
        getCurrentDate,
        logger,
        textGenerator,
        imageGenerator
    });
    const postGenerateFeedback = postGenerateFeedbackFactory({ mongoClient, config, getCurrentDate });
    const getTemplates = getTemplatesFactory({ mongoClient, config });
    const getTemplate = getTemplateFactory({ mongoClient, config });

    const getStrategyImportantDates = getStrategyImportantDatesFactory({ findStrategy });
    const postStrategyImportantDate = postStrategyImportantDateFactory({ mongoClient, config, getCurrentDate });
    const patchStrategyImportantDate = patchStrategyImportantDateFactory({ mongoClient, config, getCurrentDate });
    const deleteStrategyImportantDate = deleteStrategyImportantDateFactory({ mongoClient, config, getCurrentDate });

    const getNotifications = getNotificationsFactory({ mongoClient, config });
    const postNotificationsMarkRead = postNotificationsMarkReadFactory({ mongoClient, config });
    const auth = getAuth();
    const getNotificationPreferences = getNotificationPreferencesFactory({ auth });
    const patchNotificationPreferences = patchNotificationPreferencesFactory({ auth });

    const postFeedback = postFeedbackFactory({ mongoClient, config });

    const getWorkersHealth = getWorkersHealthFactory({ ingestionQueue, classificationQueue, generationQueue });

    await seedTemplates({ mongoClient, config });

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
        getStrategy,
        patchStrategy,
        postGenerateInitialWeek,
        postGenerateRegenerateWeek,
        postGeneratePreview,
        postGenerateRewriteCaption,
        postGenerateImage,
        getGenerationJob,
        getPosts,
        getPost,
        patchPost,
        postPostStatus,
        deletePost,
        postPostMarkShared,
        postPostsBulkApprove,
        postGenerateOnDemand,
        postGenerateOnDemandVariants,
        postGenerateFeedback,
        getTemplates,
        getTemplate,
        getStrategyImportantDates,
        postStrategyImportantDate,
        patchStrategyImportantDate,
        deleteStrategyImportantDate,
        getNotifications,
        postNotificationsMarkRead,
        getNotificationPreferences,
        patchNotificationPreferences,
        postFeedback,
        getWorkersHealth,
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
