import type { Post } from '@nova-builder/types';
import { apiFetch } from './apiFetch';

export interface GenerationJobStatus {
    jobId: string;
    status: 'waiting' | 'active' | 'completed' | 'failed';
    failedReason: string | null;
}

export const postGenerateInitialWeek = () => apiFetch<{ jobId: string }>('/generate/initial-week', { method: 'POST' });

export const postGenerateRegenerateWeek = () =>
    apiFetch<{ jobId: string }>('/generate/regenerate-week', { method: 'POST' });

export const getGenerationJob = (jobId: string) => apiFetch<GenerationJobStatus>(`/generate/jobs/${jobId}`);

export const postGeneratePreview = (opts?: { pillar?: string; platform?: string }) =>
    apiFetch<Post>('/generate/preview', { method: 'POST', body: JSON.stringify(opts ?? {}) });

export const postRewriteCaption = (postId: string, instruction: string) =>
    apiFetch<Post>('/generate/rewrite-caption', {
        method: 'POST',
        body: JSON.stringify({ postId, instruction })
    });

export const postGenerateImage = (postId: string, prompt?: string) =>
    apiFetch<Post>('/generate/image', {
        method: 'POST',
        body: JSON.stringify({ postId, prompt })
    });
