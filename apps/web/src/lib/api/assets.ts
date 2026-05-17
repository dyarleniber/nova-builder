import { apiFetch } from './apiFetch';
import type { Asset } from '@nova-builder/types';

export const getAssets = () => apiFetch<Asset[]>('/assets');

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
