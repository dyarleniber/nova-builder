import type { Strategy } from '@nova-builder/types';
import type { PatchStrategyInput } from '@nova-builder/validators';
import { apiFetch } from './apiFetch';

export const getStrategy = () => apiFetch<Strategy>('/strategy');

export const patchStrategy = (data: PatchStrategyInput) =>
    apiFetch<Strategy>('/strategy', { method: 'PATCH', body: JSON.stringify(data) });
