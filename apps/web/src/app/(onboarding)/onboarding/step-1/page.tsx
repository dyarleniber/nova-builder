'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';

export default function Step1Page() {
    const router = useRouter();
    const [loading, setLoading] = useState(false);

    const choose = async (path: 'website' | 'questionnaire') => {
        setLoading(true);
        try {
            const tokenRes = await fetch(`${process.env.NEXT_PUBLIC_API_BASE_URL}/api/auth/token`, {
                credentials: 'include'
            });
            const { token } = (await tokenRes.json()) as { token: string };
            await fetch(`${process.env.NEXT_PUBLIC_API_BASE_URL}/onboarding`, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
                body: JSON.stringify({
                    currentStep: 2,
                    completedSteps: [1],
                    partialAnswers: { intakePath: path }
                })
            });
            router.push('/onboarding/step-2');
        } catch {
            toast.error('Something went wrong. Please try again.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="space-y-8">
            <div>
                <p className="text-sm text-muted-foreground">Step 1 of 8</p>
                <h1 className="mt-1 text-2xl font-semibold">Tell us about your business</h1>
                <p className="mt-2 text-sm text-muted-foreground">
                    We'll use this to create your brand kit. Choose how you'd like to get started.
                </p>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
                <button
                    onClick={() => choose('website')}
                    disabled={loading}
                    className="flex flex-col gap-2 rounded-lg border border-border bg-card p-6 text-left transition-colors hover:border-primary hover:bg-accent disabled:opacity-50"
                >
                    <span className="text-2xl">🌐</span>
                    <span className="font-semibold">Import from website</span>
                    <span className="text-sm text-muted-foreground">
                        We'll analyze your website and pre-fill your brand profile automatically.
                    </span>
                </button>
                <button
                    onClick={() => choose('questionnaire')}
                    disabled={loading}
                    className="flex flex-col gap-2 rounded-lg border border-border bg-card p-6 text-left transition-colors hover:border-primary hover:bg-accent disabled:opacity-50"
                >
                    <span className="text-2xl">📝</span>
                    <span className="font-semibold">Fill out a questionnaire</span>
                    <span className="text-sm text-muted-foreground">
                        Answer a few guided questions about your brand, audience, and tone.
                    </span>
                </button>
            </div>
        </div>
    );
}
