import { apiFetch } from './apiFetch';
import type { BrandKit, Product } from '@nova-builder/types';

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

export const getBrandKitProducts = () => apiFetch<Product[]>('/brand-kit/products');

export const postBrandKitProduct = (data: {
    name: string;
    description?: string | null;
    price?: string | null;
    url?: string | null;
    promoteInNextCampaign?: boolean;
}) => apiFetch<Product>('/brand-kit/products', { method: 'POST', body: JSON.stringify(data) });

export const patchBrandKitProduct = (
    productId: string,
    data: {
        name?: string;
        description?: string | null;
        price?: string | null;
        url?: string | null;
        promoteInNextCampaign?: boolean;
        sortOrder?: number;
    }
) => apiFetch<Product>(`/brand-kit/products/${productId}`, { method: 'PATCH', body: JSON.stringify(data) });

export const deleteBrandKitProduct = (productId: string) =>
    apiFetch<void>(`/brand-kit/products/${productId}`, { method: 'DELETE' });
