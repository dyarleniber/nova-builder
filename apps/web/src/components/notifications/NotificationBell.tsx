'use client';

import { useState, useRef, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Bell } from 'lucide-react';
import type { Notification } from '@nova-builder/types';
import { listNotifications, markNotificationsRead } from '@/lib/api/notifications';
import { Button } from '@/components/ui/Button';

const formatRelativeTime = (date: Date): string => {
    const now = Date.now();
    const diff = now - new Date(date).getTime();
    const minutes = Math.floor(diff / 60_000);
    if (minutes < 1) return 'Just now';
    if (minutes < 60) return `${minutes}m ago`;
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return `${hours}h ago`;
    const days = Math.floor(hours / 24);
    if (days < 7) return `${days}d ago`;
    return new Date(date).toLocaleDateString();
};

export const NotificationBell = () => {
    const [open, setOpen] = useState(false);
    const containerRef = useRef<HTMLDivElement>(null);
    const queryClient = useQueryClient();

    const { data: notifications = [] } = useQuery({
        queryKey: ['notifications', 'unread'],
        queryFn: () => listNotifications({ unread: true, limit: 20 }),
        refetchInterval: 60_000
    });

    const markReadMutation = useMutation({
        mutationFn: markNotificationsRead,
        onSuccess: () => queryClient.invalidateQueries({ queryKey: ['notifications'] })
    });

    const unreadCount = notifications.filter((n) => !n.readAt).length;

    useEffect(() => {
        const handleClickOutside = (e: MouseEvent) => {
            if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
                setOpen(false);
            }
        };
        if (open) document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, [open]);

    return (
        <div ref={containerRef} className="relative">
            <Button
                variant="ghost"
                size="icon"
                aria-label={`Notifications${unreadCount > 0 ? ` (${unreadCount} unread)` : ''}`}
                onClick={() => setOpen((v) => !v)}
            >
                <Bell className="h-5 w-5" />
                {unreadCount > 0 && (
                    <span className="absolute right-1 top-1 flex h-4 w-4 items-center justify-center rounded-full bg-destructive text-xs font-medium text-destructive-foreground">
                        {unreadCount > 9 ? '9+' : unreadCount}
                    </span>
                )}
            </Button>

            {open && (
                <div className="absolute right-0 top-full z-50 mt-2 w-80 rounded-lg border border-border bg-popover shadow-md">
                    <div className="flex items-center justify-between border-b border-border px-4 py-3">
                        <p className="text-sm font-semibold">Notifications</p>
                        {unreadCount > 0 && (
                            <Button
                                variant="ghost"
                                size="sm"
                                className="text-xs"
                                onClick={() => markReadMutation.mutate({ all: true })}
                                disabled={markReadMutation.isPending}
                            >
                                Mark all read
                            </Button>
                        )}
                    </div>

                    {notifications.length === 0 ? (
                        <div className="px-4 py-8 text-center">
                            <p className="text-sm text-muted-foreground">Nothing new.</p>
                        </div>
                    ) : (
                        <ul className="max-h-96 divide-y divide-border overflow-y-auto">
                            {notifications.map((notification) => (
                                <NotificationItem
                                    key={notification.id}
                                    notification={notification}
                                    onMarkRead={(id) => markReadMutation.mutate({ ids: [id] })}
                                />
                            ))}
                        </ul>
                    )}
                </div>
            )}
        </div>
    );
};

interface NotificationItemProps {
    notification: Notification;
    onMarkRead: (id: string) => void;
}

const NotificationItem = ({ notification, onMarkRead }: NotificationItemProps) => {
    const isUnread = !notification.readAt;

    return (
        <li className={`px-4 py-3 ${isUnread ? 'bg-muted/40' : ''}`}>
            <div className="flex items-start justify-between gap-2">
                <div className="flex-1">
                    <p className={`text-sm ${isUnread ? 'font-medium' : ''}`}>{notification.title}</p>
                    <p className="mt-0.5 text-sm text-muted-foreground">{notification.body}</p>
                    <p className="mt-1 text-xs text-muted-foreground">{formatRelativeTime(notification.createdAt)}</p>
                </div>
                {isUnread && (
                    <button
                        type="button"
                        onClick={() => onMarkRead(notification.id)}
                        className="mt-0.5 shrink-0 text-xs text-muted-foreground hover:text-foreground"
                        aria-label="Mark as read"
                    >
                        Mark read
                    </button>
                )}
            </div>
        </li>
    );
};
