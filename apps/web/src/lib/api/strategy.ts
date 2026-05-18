import type { Strategy, ImportantDate } from '@nova-builder/types';
import type { PatchStrategyInput, CreateImportantDateInput, PatchImportantDateInput } from '@nova-builder/validators';
import { apiFetch } from './apiFetch';

export const getStrategy = () => apiFetch<Strategy>('/strategy');

export const patchStrategy = (data: PatchStrategyInput) =>
    apiFetch<Strategy>('/strategy', { method: 'PATCH', body: JSON.stringify(data) });

export const listImportantDates = (): Promise<ImportantDate[]> =>
    apiFetch<ImportantDate[]>('/strategy/important-dates');

export const createImportantDate = (data: CreateImportantDateInput): Promise<ImportantDate> =>
    apiFetch<ImportantDate>('/strategy/important-dates', { method: 'POST', body: JSON.stringify(data) });

export const patchImportantDate = (id: string, data: PatchImportantDateInput): Promise<ImportantDate> =>
    apiFetch<ImportantDate>(`/strategy/important-dates/${id}`, { method: 'PATCH', body: JSON.stringify(data) });

export const deleteImportantDate = (id: string): Promise<void> =>
    apiFetch<void>(`/strategy/important-dates/${id}`, { method: 'DELETE' });
