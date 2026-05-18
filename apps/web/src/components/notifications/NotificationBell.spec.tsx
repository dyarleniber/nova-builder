import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { NotificationBell } from './NotificationBell';
import type { Notification } from '@nova-builder/types';

vi.mock('@/lib/api/notifications', () => ({
    listNotifications: vi.fn(),
    markNotificationsRead: vi.fn()
}));

import { listNotifications, markNotificationsRead } from '@/lib/api/notifications';

const mockListNotifications = vi.mocked(listNotifications);
const mockMarkNotificationsRead = vi.mocked(markNotificationsRead);

const makeNotification = (partial: Partial<Notification> = {}): Notification => ({
    id: 'n1',
    workspaceId: 'ws1',
    userId: 'u1',
    type: 'posts_ready',
    title: 'Posts ready',
    body: 'Your posts are ready for review.',
    readAt: null,
    createdAt: new Date('2026-01-01T10:00:00Z'),
    ...partial
});

const renderWithQuery = (ui: React.ReactElement) => {
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    return render(<QueryClientProvider client={queryClient}>{ui}</QueryClientProvider>);
};

describe('NotificationBell', () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    it('renders a bell button', () => {
        mockListNotifications.mockResolvedValue([]);
        renderWithQuery(<NotificationBell />);
        expect(screen.getByRole('button', { name: /notifications/i })).toBeInTheDocument();
    });

    it('shows unread badge when there are unread notifications', async () => {
        mockListNotifications.mockResolvedValue([makeNotification()]);
        renderWithQuery(<NotificationBell />);
        await waitFor(() => {
            expect(screen.getByText('1')).toBeInTheDocument();
        });
    });

    it('does not show badge when all notifications are read', async () => {
        mockListNotifications.mockResolvedValue([makeNotification({ readAt: new Date() })]);
        renderWithQuery(<NotificationBell />);
        await waitFor(() => {
            expect(screen.queryByText('1')).not.toBeInTheDocument();
        });
    });

    it('opens dropdown on click and shows notifications', async () => {
        const user = userEvent.setup();
        mockListNotifications.mockResolvedValue([makeNotification()]);
        renderWithQuery(<NotificationBell />);

        await user.click(screen.getByRole('button', { name: /notifications/i }));
        expect(screen.getByText('Posts ready')).toBeInTheDocument();
        expect(screen.getByText('Your posts are ready for review.')).toBeInTheDocument();
    });

    it('shows empty state when there are no notifications', async () => {
        const user = userEvent.setup();
        mockListNotifications.mockResolvedValue([]);
        renderWithQuery(<NotificationBell />);

        await user.click(screen.getByRole('button', { name: /notifications/i }));
        expect(screen.getByText('Nothing new.')).toBeInTheDocument();
    });

    it('calls markNotificationsRead with all:true when "Mark all read" is clicked', async () => {
        const user = userEvent.setup();
        mockListNotifications.mockResolvedValue([makeNotification()]);
        mockMarkNotificationsRead.mockResolvedValue(undefined);
        renderWithQuery(<NotificationBell />);

        await waitFor(() => expect(screen.getByText('1')).toBeInTheDocument());
        await user.click(screen.getByRole('button', { name: /notifications/i }));
        await user.click(screen.getByRole('button', { name: /mark all read/i }));

        expect(mockMarkNotificationsRead).toHaveBeenCalledWith({ all: true }, expect.anything());
    });
});
