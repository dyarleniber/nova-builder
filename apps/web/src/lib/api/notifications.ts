import type { Notification, NotificationPreferences } from '@nova-builder/types';
import { apiFetch } from './apiFetch';

export interface ListNotificationsParams {
    unread?: boolean;
    page?: number;
    limit?: number;
}

interface ListNotificationsResponse {
    notifications: Notification[];
    total: number;
    page: number;
    limit: number;
}

export const listNotifications = async (params?: ListNotificationsParams): Promise<Notification[]> => {
    const searchParams = new URLSearchParams();
    if (params?.unread !== undefined) searchParams.set('unread', String(params.unread));
    if (params?.page !== undefined) searchParams.set('page', String(params.page));
    if (params?.limit !== undefined) searchParams.set('limit', String(params.limit));
    const qs = searchParams.toString();
    const res = await apiFetch<ListNotificationsResponse>(`/notifications${qs ? `?${qs}` : ''}`);
    return res.notifications;
};

export const markNotificationsRead = (body: { ids?: string[]; all?: boolean }): Promise<void> =>
    apiFetch<void>('/notifications/mark-read', { method: 'POST', body: JSON.stringify(body) });

export const getNotificationPreferences = (): Promise<NotificationPreferences> =>
    apiFetch<NotificationPreferences>('/notifications/preferences');

export const patchNotificationPreferences = (
    prefs: Partial<NotificationPreferences>
): Promise<NotificationPreferences> =>
    apiFetch<NotificationPreferences>('/notifications/preferences', { method: 'PATCH', body: JSON.stringify(prefs) });
