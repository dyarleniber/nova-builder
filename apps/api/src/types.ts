import type { MongoClient } from 'mongodb';
import type { Logger as WinstonLogger } from 'winston';

export interface Database {
    mongoClient: () => MongoClient;
    disconnect: () => Promise<void>;
}

export type { User, Workspace, OnboardingState, MeResponse } from '@nova-builder/types';

export interface Config {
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
