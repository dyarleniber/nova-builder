import type { Post, PostStatus } from '@nova-builder/types';
import type { PatchPostInput } from '@nova-builder/validators';
import { apiFetch } from './apiFetch';

export interface GetPostsFilter {
    status?: PostStatus;
    pillar?: string;
    after?: string;
    before?: string;
    limit?: number;
    skip?: number;
}

export const getPosts = (filter: GetPostsFilter = {}) => {
    const params = new URLSearchParams();
    if (filter.status) params.set('status', filter.status);
    if (filter.pillar) params.set('pillar', filter.pillar);
    if (filter.after) params.set('after', filter.after);
    if (filter.before) params.set('before', filter.before);
    if (filter.limit !== undefined) params.set('limit', String(filter.limit));
    if (filter.skip !== undefined) params.set('skip', String(filter.skip));
    const qs = params.toString();
    return apiFetch<Post[]>(`/posts${qs ? `?${qs}` : ''}`);
};

export const getPost = (postId: string) => apiFetch<Post>(`/posts/${postId}`);

export const patchPost = (postId: string, data: PatchPostInput) =>
    apiFetch<Post>(`/posts/${postId}`, { method: 'PATCH', body: JSON.stringify(data) });

export const updatePostStatus = (postId: string, action: 'approve' | 'reject' | 'draft' | 'unschedule') =>
    apiFetch<Post>(`/posts/${postId}/status`, { method: 'POST', body: JSON.stringify({ action }) });

export const deletePost = (postId: string) => apiFetch<void>(`/posts/${postId}`, { method: 'DELETE' });

export const markPostShared = (postId: string) => apiFetch<Post>(`/posts/${postId}/mark-shared`, { method: 'POST' });

export interface BulkApproveOptions {
    postIds?: string[];
    dateFrom?: string;
    dateTo?: string;
}

export const bulkApprovePosts = (options: BulkApproveOptions) =>
    apiFetch<Post[]>('/posts/bulk-approve', {
        method: 'POST',
        body: JSON.stringify(options)
    });
