import express, {
    type Express,
    type RequestHandler,
    type ErrorRequestHandler,
    type Router,
    type Request,
    type Response,
    type NextFunction
} from 'express';
import { toNodeHandler } from 'better-auth/node';
import { getAuth } from './auth.js';
import { apiRateLimiter } from './infrastructure/middleware/rateLimiter.js';

const devLocalhostCors = (req: Request, res: Response, next: NextFunction) => {
    const origin = req.headers.origin ?? '';
    if (/^https?:\/\/localhost(:\d+)?$/.test(origin)) {
        res.setHeader('Access-Control-Allow-Origin', origin);
        res.setHeader('Access-Control-Allow-Credentials', 'true');
        res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PUT,PATCH,DELETE,OPTIONS');
        res.setHeader('Access-Control-Allow-Headers', 'Content-Type,Authorization,set-auth-token');
        res.setHeader('Access-Control-Expose-Headers', 'set-auth-token');
        if (req.method === 'OPTIONS') {
            res.sendStatus(204);
            return;
        }
    }
    next();
};

export interface ServerDeps {
    getHealth: RequestHandler;
    getMe: RequestHandler;
    patchMe: RequestHandler;
    requireAuth: RequestHandler;
    requireWorkspace: RequestHandler;
    errorHandler: ErrorRequestHandler;
    getOnboarding: RequestHandler;
    patchOnboarding: RequestHandler;
    postIngestWebsite: RequestHandler;
    getIngestWebsiteJob: RequestHandler;
    postCompleteOnboarding: RequestHandler;
    getBrandKit: RequestHandler;
    patchBrandKit: RequestHandler;
    postBrandKitFromQuestionnaire: RequestHandler;
    patchBrandKitGuidelines: RequestHandler;
    getBrandKitProducts: RequestHandler;
    postBrandKitProduct: RequestHandler;
    patchBrandKitProduct: RequestHandler;
    deleteBrandKitProduct: RequestHandler;
    postAssetUploadUrl: RequestHandler;
    postAssetConfirm: RequestHandler;
    getAssets: RequestHandler;
    getAsset: RequestHandler;
    patchAsset: RequestHandler;
    deleteAsset: RequestHandler;
    postStrategyFromQuestionnaire: RequestHandler;
    getStrategy: RequestHandler;
    patchStrategy: RequestHandler;
    postGenerateInitialWeek: RequestHandler;
    postGenerateRegenerateWeek: RequestHandler;
    postGeneratePreview: RequestHandler;
    postGenerateRewriteCaption: RequestHandler;
    postGenerateImage: RequestHandler;
    getGenerationJob: RequestHandler;
    getPosts: RequestHandler;
    getPost: RequestHandler;
    patchPost: RequestHandler;
    postPostStatus: RequestHandler;
    deletePost: RequestHandler;
    postPostMarkShared: RequestHandler;
    postPostsBulkApprove: RequestHandler;
    postGenerateOnDemand: RequestHandler;
    postGenerateOnDemandVariants: RequestHandler;
    postGenerateFeedback: RequestHandler;
    getTemplates: RequestHandler;
    getTemplate: RequestHandler;
    getStrategyImportantDates: RequestHandler;
    postStrategyImportantDate: RequestHandler;
    patchStrategyImportantDate: RequestHandler;
    deleteStrategyImportantDate: RequestHandler;
    getNotifications: RequestHandler;
    postNotificationsMarkRead: RequestHandler;
    getNotificationPreferences: RequestHandler;
    patchNotificationPreferences: RequestHandler;
    postFeedback: RequestHandler;
    getWorkersHealth: RequestHandler;
    devUploadsRouter?: Router;
}

export const createServer = (deps: ServerDeps): Express => {
    const app = express();

    if (deps.devUploadsRouter) {
        app.use(devLocalhostCors);
    }

    app.all('/api/auth/*splat', toNodeHandler(getAuth()));

    if (deps.devUploadsRouter) {
        app.use('/dev/uploads', deps.devUploadsRouter);
    }

    app.use(express.json({ limit: '10mb' }));
    app.use(express.urlencoded({ extended: true }));
    app.use(apiRateLimiter);

    app.get('/health', deps.getHealth);
    app.get('/me', deps.requireAuth, deps.getMe);
    app.patch('/me', deps.requireAuth, deps.requireWorkspace, deps.patchMe);

    app.get('/onboarding', deps.requireAuth, deps.requireWorkspace, deps.getOnboarding);
    app.patch('/onboarding', deps.requireAuth, deps.requireWorkspace, deps.patchOnboarding);
    app.post('/onboarding/ingest-website', deps.requireAuth, deps.requireWorkspace, deps.postIngestWebsite);
    app.get('/onboarding/ingest-website/:jobId', deps.requireAuth, deps.getIngestWebsiteJob);
    app.post('/onboarding/complete', deps.requireAuth, deps.requireWorkspace, deps.postCompleteOnboarding);

    app.get('/brand-kit', deps.requireAuth, deps.requireWorkspace, deps.getBrandKit);
    app.patch('/brand-kit', deps.requireAuth, deps.requireWorkspace, deps.patchBrandKit);
    app.post(
        '/brand-kit/from-questionnaire',
        deps.requireAuth,
        deps.requireWorkspace,
        deps.postBrandKitFromQuestionnaire
    );
    app.patch('/brand-kit/guidelines', deps.requireAuth, deps.requireWorkspace, deps.patchBrandKitGuidelines);
    app.get('/brand-kit/products', deps.requireAuth, deps.requireWorkspace, deps.getBrandKitProducts);
    app.post('/brand-kit/products', deps.requireAuth, deps.requireWorkspace, deps.postBrandKitProduct);
    app.patch('/brand-kit/products/:productId', deps.requireAuth, deps.requireWorkspace, deps.patchBrandKitProduct);
    app.delete('/brand-kit/products/:productId', deps.requireAuth, deps.requireWorkspace, deps.deleteBrandKitProduct);

    app.post('/assets/upload-url', deps.requireAuth, deps.requireWorkspace, deps.postAssetUploadUrl);
    app.post('/assets/:assetId/confirm', deps.requireAuth, deps.requireWorkspace, deps.postAssetConfirm);
    app.get('/assets', deps.requireAuth, deps.requireWorkspace, deps.getAssets);
    app.get('/assets/:assetId', deps.requireAuth, deps.requireWorkspace, deps.getAsset);
    app.patch('/assets/:assetId', deps.requireAuth, deps.requireWorkspace, deps.patchAsset);
    app.delete('/assets/:assetId', deps.requireAuth, deps.requireWorkspace, deps.deleteAsset);

    // Important dates — registered before /strategy and /strategy/:... to avoid parameter conflicts
    app.get('/strategy/important-dates', deps.requireAuth, deps.requireWorkspace, deps.getStrategyImportantDates);
    app.post('/strategy/important-dates', deps.requireAuth, deps.requireWorkspace, deps.postStrategyImportantDate);
    app.patch(
        '/strategy/important-dates/:dateId',
        deps.requireAuth,
        deps.requireWorkspace,
        deps.patchStrategyImportantDate
    );
    app.delete(
        '/strategy/important-dates/:dateId',
        deps.requireAuth,
        deps.requireWorkspace,
        deps.deleteStrategyImportantDate
    );

    app.post(
        '/strategy/from-questionnaire',
        deps.requireAuth,
        deps.requireWorkspace,
        deps.postStrategyFromQuestionnaire
    );
    app.get('/strategy', deps.requireAuth, deps.requireWorkspace, deps.getStrategy);
    app.patch('/strategy', deps.requireAuth, deps.requireWorkspace, deps.patchStrategy);

    app.post('/generate/initial-week', deps.requireAuth, deps.requireWorkspace, deps.postGenerateInitialWeek);
    app.post('/generate/regenerate-week', deps.requireAuth, deps.requireWorkspace, deps.postGenerateRegenerateWeek);
    app.post('/generate/preview', deps.requireAuth, deps.requireWorkspace, deps.postGeneratePreview);
    app.post('/generate/rewrite-caption', deps.requireAuth, deps.requireWorkspace, deps.postGenerateRewriteCaption);
    app.post('/generate/image', deps.requireAuth, deps.requireWorkspace, deps.postGenerateImage);
    app.post('/generate/on-demand', deps.requireAuth, deps.requireWorkspace, deps.postGenerateOnDemand);
    app.post(
        '/generate/on-demand/:draftId/variants',
        deps.requireAuth,
        deps.requireWorkspace,
        deps.postGenerateOnDemandVariants
    );
    app.post('/generate/feedback', deps.requireAuth, deps.requireWorkspace, deps.postGenerateFeedback);
    app.get('/generate/jobs/:jobId', deps.requireAuth, deps.getGenerationJob);

    app.get('/posts', deps.requireAuth, deps.requireWorkspace, deps.getPosts);
    // registered before /:postId so Express doesn't interpret 'bulk-approve' as a param
    app.post('/posts/bulk-approve', deps.requireAuth, deps.requireWorkspace, deps.postPostsBulkApprove);
    app.get('/posts/:postId', deps.requireAuth, deps.requireWorkspace, deps.getPost);
    app.patch('/posts/:postId', deps.requireAuth, deps.requireWorkspace, deps.patchPost);
    app.post('/posts/:postId/status', deps.requireAuth, deps.requireWorkspace, deps.postPostStatus);
    app.delete('/posts/:postId', deps.requireAuth, deps.requireWorkspace, deps.deletePost);
    app.post('/posts/:postId/mark-shared', deps.requireAuth, deps.requireWorkspace, deps.postPostMarkShared);

    app.get('/templates', deps.requireAuth, deps.requireWorkspace, deps.getTemplates);
    app.get('/templates/:templateId', deps.requireAuth, deps.requireWorkspace, deps.getTemplate);

    app.get('/notifications', deps.requireAuth, deps.requireWorkspace, deps.getNotifications);
    app.post('/notifications/mark-read', deps.requireAuth, deps.requireWorkspace, deps.postNotificationsMarkRead);
    app.get('/notifications/preferences', deps.requireAuth, deps.getNotificationPreferences);
    app.patch('/notifications/preferences', deps.requireAuth, deps.patchNotificationPreferences);

    app.post('/feedback', deps.requireAuth, deps.requireWorkspace, deps.postFeedback);

    app.get('/health/workers', deps.getWorkersHealth);

    app.use(deps.errorHandler);

    return app;
};
