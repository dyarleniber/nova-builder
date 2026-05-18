import type { Template, TemplateCategory } from '@nova-builder/types';
import { apiFetch } from './apiFetch';

export const getTemplates = (category?: TemplateCategory) => {
    const qs = category ? `?category=${category}` : '';
    return apiFetch<Template[]>(`/templates${qs}`);
};

export const getTemplate = (templateId: string) => apiFetch<Template>(`/templates/${templateId}`);
