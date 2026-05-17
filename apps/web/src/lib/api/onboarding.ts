import { apiFetch } from './apiFetch';
import type { OnboardingState } from '@nova-builder/types';

export const getOnboarding = () => apiFetch<OnboardingState>('/onboarding');

export const patchOnboarding = (data: {
    currentStep?: number;
    completedSteps?: number[];
    partialAnswers?: Record<string, unknown>;
}) => apiFetch<{ ok: boolean }>('/onboarding', { method: 'PATCH', body: JSON.stringify(data) });

export const postIngestWebsite = (url: string) =>
    apiFetch<{ jobId: string }>('/onboarding/ingest-website', {
        method: 'POST',
        body: JSON.stringify({ url })
    });

export const getIngestWebsiteJob = (jobId: string) =>
    apiFetch<{ jobId: string; status: string; failedReason: string | null }>(`/onboarding/ingest-website/${jobId}`);

export const postCompleteOnboarding = () => apiFetch<{ ok: boolean }>('/onboarding/complete', { method: 'POST' });
