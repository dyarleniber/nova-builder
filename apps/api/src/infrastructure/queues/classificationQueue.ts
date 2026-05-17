import { Queue } from 'bullmq';
import type { Redis } from 'ioredis';

export const CLASSIFICATION_QUEUE_NAME = 'asset-classification';

export interface ClassifyAssetJobData {
    workspaceId: string;
    assetId: string;
    filename: string;
    mimeType: string;
}

export type ClassificationQueue = Queue<ClassifyAssetJobData>;

export const createClassificationQueue = (redis: Redis): ClassificationQueue => {
    return new Queue<ClassifyAssetJobData>(CLASSIFICATION_QUEUE_NAME, { connection: redis });
};
