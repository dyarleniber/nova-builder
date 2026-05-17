'use client';

import type { User } from '@nova-builder/types';
import { useRouter } from 'next/navigation';
import { authClient } from '@/lib/auth/client';
import { Button } from '@/components/ui/Button';
import { toast } from 'sonner';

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
                    <div className="flex items-center gap-3">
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
