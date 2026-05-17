'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/Button';
import { toast } from 'sonner';
import type { BrandKit } from '@nova-builder/types';

export default function Step8Page() {
    const router = useRouter();
    const [brandKit, setBrandKit] = useState<BrandKit | null>(null);
    const [loading, setLoading] = useState(true);
    const [completing, setCompleting] = useState(false);

    const getToken = async () => {
        const tokenRes = await fetch(`${process.env.NEXT_PUBLIC_API_BASE_URL}/api/auth/token`, {
            credentials: 'include'
        });
        const { token } = (await tokenRes.json()) as { token: string };
        return token;
    };

    useEffect(() => {
        const fetchBrandKit = async () => {
            try {
                const token = await getToken();
                const res = await fetch(`${process.env.NEXT_PUBLIC_API_BASE_URL}/brand-kit`, {
                    headers: { Authorization: `Bearer ${token}` }
                });
                if (!res.ok) throw new Error('Failed to fetch');
                const data = (await res.json()) as BrandKit | null;
                setBrandKit(data);
            } catch {
                toast.error('Failed to load brand summary.');
            } finally {
                setLoading(false);
            }
        };
        void fetchBrandKit();
    }, []);

    const handleGenerate = async () => {
        setCompleting(true);
        try {
            const token = await getToken();
            await fetch(`${process.env.NEXT_PUBLIC_API_BASE_URL}/onboarding/complete`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }
            });
            router.push('/calendar');
        } catch {
            toast.error('Something went wrong. Please try again.');
            setCompleting(false);
        }
    };

    if (loading) {
        return (
            <div className="space-y-8">
                <div>
                    <p className="text-sm text-muted-foreground">Step 8 of 8</p>
                    <h1 className="mt-1 text-2xl font-semibold">You're all set!</h1>
                </div>
                <div className="flex items-center justify-center py-12">
                    <div className="h-8 w-8 animate-spin rounded-full border-4 border-border border-t-primary" />
                </div>
            </div>
        );
    }

    return (
        <div className="space-y-8">
            <div>
                <p className="text-sm text-muted-foreground">Step 8 of 8</p>
                <h1 className="mt-1 text-2xl font-semibold">You're all set!</h1>
                <p className="mt-2 text-sm text-muted-foreground">
                    Here's a summary of your brand kit. Everything looks good? Let's generate your first week of
                    content.
                </p>
            </div>

            {brandKit && (
                <div className="rounded-lg border border-border bg-card p-6 space-y-4">
                    <div className="flex items-center justify-between">
                        <h2 className="font-semibold text-lg">Brand Summary</h2>
                    </div>

                    <div className="divide-y divide-border">
                        {brandKit.businessName && (
                            <div className="flex items-start justify-between py-3">
                                <div className="space-y-0.5">
                                    <p className="text-sm font-medium text-muted-foreground">Business Name</p>
                                    <p className="text-sm">{brandKit.businessName}</p>
                                </div>
                                <button
                                    onClick={() => router.push('/onboarding/step-3')}
                                    className="text-xs text-primary hover:underline"
                                >
                                    Edit
                                </button>
                            </div>
                        )}

                        {brandKit.industry && (
                            <div className="flex items-start justify-between py-3">
                                <div className="space-y-0.5">
                                    <p className="text-sm font-medium text-muted-foreground">Industry</p>
                                    <p className="text-sm">{brandKit.industry}</p>
                                </div>
                                <button
                                    onClick={() => router.push('/onboarding/step-3')}
                                    className="text-xs text-primary hover:underline"
                                >
                                    Edit
                                </button>
                            </div>
                        )}

                        {brandKit.description && (
                            <div className="flex items-start justify-between py-3">
                                <div className="space-y-0.5">
                                    <p className="text-sm font-medium text-muted-foreground">Description</p>
                                    <p className="text-sm">{brandKit.description}</p>
                                </div>
                                <button
                                    onClick={() => router.push('/onboarding/step-4')}
                                    className="text-xs text-primary hover:underline"
                                >
                                    Edit
                                </button>
                            </div>
                        )}

                        {brandKit.tone && brandKit.tone.length > 0 && (
                            <div className="flex items-start justify-between py-3">
                                <div className="space-y-0.5">
                                    <p className="text-sm font-medium text-muted-foreground">Brand Tone</p>
                                    <div className="flex flex-wrap gap-1 mt-1">
                                        {brandKit.tone.map((t) => (
                                            <span
                                                key={t}
                                                className="rounded-full bg-secondary px-2.5 py-0.5 text-xs text-secondary-foreground"
                                            >
                                                {t}
                                            </span>
                                        ))}
                                    </div>
                                </div>
                                <button
                                    onClick={() => router.push('/onboarding/step-4')}
                                    className="text-xs text-primary hover:underline"
                                >
                                    Edit
                                </button>
                            </div>
                        )}

                        {brandKit.targetAudience && (
                            <div className="flex items-start justify-between py-3">
                                <div className="space-y-0.5">
                                    <p className="text-sm font-medium text-muted-foreground">Target Audience</p>
                                    <p className="text-sm">{brandKit.targetAudience}</p>
                                </div>
                                <button
                                    onClick={() => router.push('/onboarding/step-4')}
                                    className="text-xs text-primary hover:underline"
                                >
                                    Edit
                                </button>
                            </div>
                        )}

                        {brandKit.primaryColor && (
                            <div className="flex items-start justify-between py-3">
                                <div className="space-y-0.5">
                                    <p className="text-sm font-medium text-muted-foreground">Primary Color</p>
                                    <div className="flex items-center gap-2">
                                        <span
                                            className="h-4 w-4 rounded-full border border-border"
                                            style={{ backgroundColor: brandKit.primaryColor }}
                                        />
                                        <p className="text-sm">{brandKit.primaryColor}</p>
                                    </div>
                                </div>
                                <button
                                    onClick={() => router.push('/onboarding/step-3')}
                                    className="text-xs text-primary hover:underline"
                                >
                                    Edit
                                </button>
                            </div>
                        )}

                        {brandKit.guidelines && (
                            <div className="flex items-start justify-between py-3">
                                <div className="space-y-0.5">
                                    <p className="text-sm font-medium text-muted-foreground">Guidelines</p>
                                    {brandKit.guidelines.alwaysUse.length > 0 && (
                                        <p className="text-xs text-muted-foreground">
                                            Always use: {brandKit.guidelines.alwaysUse.join(', ')}
                                        </p>
                                    )}
                                    {brandKit.guidelines.avoid.length > 0 && (
                                        <p className="text-xs text-muted-foreground">
                                            Avoid: {brandKit.guidelines.avoid.join(', ')}
                                        </p>
                                    )}
                                </div>
                                <button
                                    onClick={() => router.push('/onboarding/step-6')}
                                    className="text-xs text-primary hover:underline"
                                >
                                    Edit
                                </button>
                            </div>
                        )}
                    </div>
                </div>
            )}

            {!brandKit && (
                <div className="rounded-lg border border-border bg-card p-6">
                    <p className="text-sm text-muted-foreground">
                        No brand kit found.{' '}
                        <button
                            onClick={() => router.push('/onboarding/step-3')}
                            className="text-primary underline underline-offset-4"
                        >
                            Go back and set it up
                        </button>
                    </p>
                </div>
            )}

            <div className="flex items-center justify-between">
                <Button variant="ghost" onClick={() => router.push('/onboarding/step-7')}>
                    Back
                </Button>
                <Button size="lg" onClick={handleGenerate} disabled={completing} className="px-8">
                    {completing ? 'Generating...' : 'Generate my first week'}
                </Button>
            </div>
        </div>
    );
}
