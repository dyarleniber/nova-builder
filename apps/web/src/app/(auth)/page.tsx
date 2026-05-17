import { redirect } from 'next/navigation';
import { getMe } from '@/lib/api/me';

export default async function RootPage() {
    const me = await getMe().catch(() => redirect('/sign-in'));

    if (!me.onboarding.completedAt) {
        redirect('/onboarding');
    }

    redirect('/calendar');
}
