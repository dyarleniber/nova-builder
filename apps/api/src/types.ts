import type { MongoClient } from 'mongodb';
import type { Logger as WinstonLogger } from 'winston';
import type { PostStatus } from '@nova-builder/types';

export interface Database {
    mongoClient: () => MongoClient;
    disconnect: () => Promise<void>;
}

export type { User, Workspace, OnboardingState, MeResponse, PostStatus } from '@nova-builder/types';

export interface Config {
    devMocks: boolean;
    server: {
        port: number;
        nodeEnv: string;
    };
    api: {
        baseUrl: string;
    };
    db: {
        uri: string;
        collections: {
            workspaces: string;
            workspaceMembers: string;
            onboardingStates: string;
            brandKits: string;
            products: string;
            assets: string;
            strategies: string;
            posts: string;
            postRevisions: string;
            auditLogs: string;
            templates: string;
            generationFeedback: string;
            notifications: string;
            feedback: string;
        };
    };
    redis: {
        url: string;
    };
    auth: {
        secret: string;
        cookieDomain: string | undefined;
    };
    email: {
        from: string;
    };
    web: {
        trustedOrigins: string[];
    };
    storage: {
        r2Endpoint: string;
        r2AccessKeyId: string;
        r2SecretAccessKey: string;
        r2BucketName: string;
        r2PublicUrl: string;
    };
    ai: {
        vertexProjectId: string;
        vertexLocation: string;
    };
}

export type Logger = WinstonLogger;
export type GetMongoClient = () => MongoClient;
export type GetCurrentDate = () => Date;

export interface WorkspaceDocument {
    _id?: string;
    id: string;
    name: string;
    ownerId: string;
    settings: Record<string, unknown>;
    createdAt: Date;
    updatedAt: Date;
}

export interface OnboardingStateDocument {
    _id?: string;
    id: string;
    workspaceId: string;
    currentStep: number;
    completedSteps: number[];
    partialAnswers: Record<string, unknown>;
    completedAt: Date | null;
    createdAt: Date;
    updatedAt: Date;
}

export interface BrandKitDocument {
    _id?: unknown;
    id: string;
    workspaceId: string;
    businessName: string | null;
    industry: string | null;
    description: string | null;
    primaryColor: string | null;
    secondaryColor: string | null;
    accentColor: string | null;
    logoUrl: string | null;
    fontFamily: string | null;
    visualStyle: string | null;
    tone: string[];
    writingStyle: string | null;
    targetAudience: string | null;
    audienceAge: string | null;
    audienceLocation: string | null;
    competitors: string[];
    guidelines: { alwaysUse: string[]; avoid: string[]; extraInstructions: string } | null;
    confidence: Record<string, number> | null;
    createdAt: Date;
    updatedAt: Date;
}

export interface ProductDocument {
    _id?: unknown;
    id: string;
    workspaceId: string;
    name: string;
    description: string | null;
    price: string | null;
    url: string | null;
    promoteInNextCampaign: boolean;
    sortOrder: number;
    createdAt: Date;
    updatedAt: Date;
}

export interface AssetDocument {
    _id?: unknown;
    id: string;
    workspaceId: string;
    filename: string;
    mimeType: string;
    sizeBytes: number;
    r2Key: string;
    publicUrl: string | null;
    category: string;
    tags: string[];
    status: 'pending' | 'ready' | 'deleted';
    classifiedAt: Date | null;
    createdAt: Date;
    updatedAt: Date;
}

export interface StrategyDocument {
    _id?: unknown;
    id: string;
    workspaceId: string;
    goals: string[];
    cadence: string | null;
    platforms: string[];
    pillars: Array<{ name: string; description: string; percentage: number }>;
    importantDates: Array<{ id: string; label: string; date: string; type: string }>;
    targetAudience: string | null;
    createdAt: Date;
    updatedAt: Date;
}

export interface PostRevisionDocument {
    id: string;
    caption: string;
    hashtags: string[];
    editedAt: Date;
    editedBy: 'ai' | 'user';
}

export interface PostDocument {
    _id?: unknown;
    id: string;
    workspaceId: string;
    status: PostStatus | 'deleted';
    caption: string;
    hashtags: string[];
    imageUrl: string | null;
    imagePrompt: string | null;
    pillar: string | null;
    scheduledAt: Date | null;
    publishedAt: Date | null;
    sharedAt: Date | null;
    platform: string | null;
    generationJobId: string | null;
    revisions: PostRevisionDocument[];
    createdAt: Date;
    updatedAt: Date;
}

export interface TemplateDocument {
    _id?: unknown;
    id: string;
    workspaceId: string | null;
    name: string;
    category: string;
    description: string;
    promptStructure: string;
    exampleOutput: string | null;
    isSystem: boolean;
    createdAt: Date;
    updatedAt: Date;
}

export interface GenerationFeedbackDocument {
    _id?: import('mongodb').ObjectId;
    id: string;
    workspaceId: string;
    postId: string;
    feedbackType: 'kept-as-is' | 'edited-heavily' | 'rejected';
    reason: string | null;
    createdAt: Date;
}

export interface NotificationDocument {
    _id?: unknown;
    id: string;
    workspaceId: string;
    userId: string;
    type: string;
    title: string;
    body: string;
    readAt: Date | null;
    createdAt: Date;
}

export interface FeedbackDocument {
    _id?: import('mongodb').ObjectId;
    id: string;
    workspaceId: string;
    userId: string;
    rating: number;
    text: string | null;
    route: string | null;
    createdAt: Date;
}

export interface AuditLogDocument {
    _id?: unknown;
    id: string;
    workspaceId: string;
    entityType: 'post';
    entityId: string;
    action: string;
    before: Record<string, unknown> | null;
    after: Record<string, unknown> | null;
    performedBy: 'user' | 'system';
    performedAt: Date;
}
