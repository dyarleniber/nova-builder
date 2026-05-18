import { Queue } from 'bullmq';
import type { Redis } from 'ioredis';

export const GENERATION_QUEUE_NAME = 'post-generation';

export interface GenerateInitialWeekJobData {
    type: 'initial-week' | 'regenerate-week';
    workspaceId: string;
}

export interface GenerateSinglePostJobData {
    type: 'single-post';
    workspaceId: string;
    postId: string;
}

export interface GenerateImageJobData {
    type: 'image';
    workspaceId: string;
    postId: string;
    prompt: string;
}

export type GenerationJobData = GenerateInitialWeekJobData | GenerateSinglePostJobData | GenerateImageJobData;

export type GenerationQueue = Queue<GenerationJobData>;

export const createGenerationQueue = (redis: Redis): GenerationQueue => {
    return new Queue<GenerationJobData>(GENERATION_QUEUE_NAME, { connection: redis });
};
