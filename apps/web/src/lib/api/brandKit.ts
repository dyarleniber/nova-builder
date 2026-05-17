import { apiFetch } from './apiFetch';
import type { BrandKit } from '@nova-builder/types';

export const getBrandKit = () => apiFetch<BrandKit | null>('/brand-kit');

export const patchBrandKit = (data: Partial<BrandKit>) =>
    apiFetch<BrandKit>('/brand-kit', { method: 'PATCH', body: JSON.stringify(data) });

export const postBrandKitFromQuestionnaire = (data: {
    businessName: string;
    industry?: string;
    description?: string;
    tone: string[];
    writingStyle?: string;
    targetAudience?: string;
    audienceAge?: string;
    audienceLocation?: string;
    competitors?: string[];
}) => apiFetch<BrandKit>('/brand-kit/from-questionnaire', { method: 'POST', body: JSON.stringify(data) });

export const patchBrandKitGuidelines = (data: { alwaysUse?: string[]; avoid?: string[]; extraInstructions?: string }) =>
    apiFetch<BrandKit>('/brand-kit/guidelines', { method: 'PATCH', body: JSON.stringify(data) });

export const getBrandKitProducts = () => apiFetch<import('@nova-builder/types').Product[]>('/brand-kit/products');

export const postBrandKitProduct = (data: {
    name: string;
    description?: string | null;
    price?: string | null;
    url?: string | null;
    promoteInNextCampaign?: boolean;
}) =>
    apiFetch<import('@nova-builder/types').Product>('/brand-kit/products', {
        method: 'POST',
        body: JSON.stringify(data)
    });
