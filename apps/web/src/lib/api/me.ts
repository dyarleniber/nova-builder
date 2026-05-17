import type { MeResponse } from '@nova-builder/types';
import { apiFetch } from './apiFetch';

export const getMe = async (): Promise<MeResponse> => {
    return apiFetch<MeResponse>('/me');
};
