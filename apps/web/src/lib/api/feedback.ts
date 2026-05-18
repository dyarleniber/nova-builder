import type { FeedbackSubmission } from '@nova-builder/types';
import { apiFetch } from './apiFetch';

export const submitFeedback = (data: { rating: number; text?: string; route?: string }): Promise<FeedbackSubmission> =>
    apiFetch<FeedbackSubmission>('/feedback', { method: 'POST', body: JSON.stringify(data) });
