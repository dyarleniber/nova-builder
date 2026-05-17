import { Queue } from 'bullmq';
import type { Redis } from 'ioredis';

export const INGESTION_QUEUE_NAME = 'website-ingestion';

export interface IngestWebsiteJobData {
    workspaceId: string;
    url: string;
}

export type IngestionQueue = Queue<IngestWebsiteJobData>;

export const createIngestionQueue = (redis: Redis): IngestionQueue => {
    return new Queue<IngestWebsiteJobData>(INGESTION_QUEUE_NAME, { connection: redis });
};
