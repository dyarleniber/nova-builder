import { apiFetch } from './apiFetch';
import type { Asset } from '@nova-builder/types';

export interface GetAssetsFilter {
    category?: string;
    tag?: string;
    after?: string;
    before?: string;
    limit?: number;
    skip?: number;
}

export const getAssets = (filter: GetAssetsFilter = {}) => {
    const params = new URLSearchParams();
    if (filter.category) params.set('category', filter.category);
    if (filter.tag) params.set('tag', filter.tag);
    if (filter.after) params.set('after', filter.after);
    if (filter.before) params.set('before', filter.before);
    if (filter.limit !== undefined) params.set('limit', String(filter.limit));
    if (filter.skip !== undefined) params.set('skip', String(filter.skip));
    const qs = params.toString();
    return apiFetch<Asset[]>(`/assets${qs ? `?${qs}` : ''}`);
};

export const getAsset = (assetId: string) => apiFetch<Asset>(`/assets/${assetId}`);

export const patchAsset = (assetId: string, data: { category?: string; tags?: string[] }) =>
    apiFetch<Asset>(`/assets/${assetId}`, { method: 'PATCH', body: JSON.stringify(data) });

export const deleteAsset = (assetId: string) => apiFetch<void>(`/assets/${assetId}`, { method: 'DELETE' });

export const postAssetUploadUrl = (data: {
    filename: string;
    mimeType: string;
    sizeBytes: number;
    category: 'logo' | 'product' | 'team' | 'lifestyle' | 'background' | 'other';
}) =>
    apiFetch<{ assetId: string; uploadUrl: string; r2Key: string }>('/assets/upload-url', {
        method: 'POST',
        body: JSON.stringify(data)
    });

export const postAssetConfirm = (assetId: string, tags?: string[]) =>
    apiFetch<Asset>(`/assets/${assetId}/confirm`, {
        method: 'POST',
        body: JSON.stringify({ tags })
    });
