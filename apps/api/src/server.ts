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

    app.post(
        '/strategy/from-questionnaire',
        deps.requireAuth,
        deps.requireWorkspace,
        deps.postStrategyFromQuestionnaire
    );

    app.use(deps.errorHandler);

    return app;
};
