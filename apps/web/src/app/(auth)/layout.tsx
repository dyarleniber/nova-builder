import { redirect } from 'next/navigation';
import type { MeResponse } from '@nova-builder/types';
import { getMe } from '@/lib/api/me';
import { WorkspaceProvider } from '@/contexts/workspace';
import { AppShell } from '@/components/layout/AppShell';
import { FeedbackWidget } from '@/components/feedback/FeedbackWidget';

interface Props {
    children: React.ReactNode;
}

export default async function AuthLayout({ children }: Props) {
    const me: MeResponse = await getMe().catch(() => redirect('/sign-in'));

    if (!me.onboarding.completedAt) {
        redirect('/onboarding');
    }

    return (
        <WorkspaceProvider value={me}>
            <AppShell user={me.user}>{children}</AppShell>
            <FeedbackWidget />
        </WorkspaceProvider>
    );
}
