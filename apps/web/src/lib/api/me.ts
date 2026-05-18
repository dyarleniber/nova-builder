import type { MeResponse, User } from '@nova-builder/types';
import type { UpdateProfileInput } from '@nova-builder/validators';
import { apiFetch } from './apiFetch';

export const getMe = async (): Promise<MeResponse> => {
    return apiFetch<MeResponse>('/me');
};

export const patchMe = (data: UpdateProfileInput): Promise<User> =>
    apiFetch<User>('/me', { method: 'PATCH', body: JSON.stringify(data) });
