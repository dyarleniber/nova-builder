import { redirect } from 'next/navigation';
import { getMe } from '@/lib/api/me';

export default async function OnboardingIndexPage() {
    const me = await getMe().catch(() => redirect('/sign-in'));
    const step = me.onboarding.currentStep ?? 1;
    redirect(`/onboarding/step-${step}`);
}
