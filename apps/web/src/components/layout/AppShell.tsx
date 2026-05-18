'use client';

import type { User } from '@nova-builder/types';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { authClient } from '@/lib/auth/client';
import { Button } from '@/components/ui/Button';
import { toast } from 'sonner';
import { NotificationBell } from '@/components/notifications/NotificationBell';

interface Props {
    user: User;
    children: React.ReactNode;
}

export const AppShell = ({ user, children }: Props) => {
    const router = useRouter();

    const handleSignOut = async () => {
        await authClient.signOut();
        toast.success('Signed out');
        router.push('/sign-in');
    };

    return (
        <div className="min-h-screen bg-background">
            <header className="border-b border-border bg-card">
                <div className="mx-auto flex h-14 max-w-7xl items-center justify-between px-4">
                    <span className="text-base font-semibold text-primary">Nova Builder</span>
                    <nav className="hidden items-center gap-4 sm:flex">
                        <Link href="/calendar" className="text-sm text-muted-foreground hover:text-foreground">
                            Calendar
                        </Link>
                        <Link href="/approve" className="text-sm text-muted-foreground hover:text-foreground">
                            Approve
                        </Link>
                        <Link href="/compose" className="text-sm text-muted-foreground hover:text-foreground">
                            Create post
                        </Link>
                        <Link href="/brand-kit" className="text-sm text-muted-foreground hover:text-foreground">
                            Brand kit
                        </Link>
                        <Link href="/strategy" className="text-sm text-muted-foreground hover:text-foreground">
                            Strategy
                        </Link>
                    </nav>
                    <div className="flex items-center gap-2">
                        <NotificationBell />
                        <Link href="/settings" className="text-sm text-muted-foreground hover:text-foreground">
                            Settings
                        </Link>
                        <span className="text-sm text-muted-foreground">{user.email}</span>
                        <Button variant="ghost" size="sm" onClick={handleSignOut}>
                            Sign out
                        </Button>
                    </div>
                </div>
            </header>
            <main className="mx-auto max-w-7xl px-4 py-6">{children}</main>
        </div>
    );
};
