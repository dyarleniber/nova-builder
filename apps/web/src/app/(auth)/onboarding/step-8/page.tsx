'use client';

import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/Button';
import { toast } from 'sonner';
import { RefreshCw } from 'lucide-react';
import type { BrandKit } from '@nova-builder/types';
import { apiFetch } from '@/lib/api/apiFetch';
import { postGenerateInitialWeek, getGenerationJob } from '@/lib/api/generation';

const POLLING_MESSAGES = [
    'Reading your brand kit…',
    'Planning your content calendar…',
    'Writing captions…',
    'Choosing the right tone…',
    'Adding hashtags…',
    'Almost there…'
];

export default function Step8Page() {
    const router = useRouter();
    const [brandKit, setBrandKit] = useState<BrandKit | null>(null);
    const [loading, setLoading] = useState(true);
    const [generating, setGenerating] = useState(false);
    const [pollingMessage, setPollingMessage] = useState(POLLING_MESSAGES[0]);
    const pollingInterval = useRef<ReturnType<typeof setInterval> | null>(null);
    const messageInterval = useRef<ReturnType<typeof setInterval> | null>(null);

    useEffect(() => {
        const fetchBrandKit = async () => {
            try {
                const data = await apiFetch<BrandKit | null>('/brand-kit');
                setBrandKit(data);
            } catch {
                toast.error('Failed to load brand summary.');
            } finally {
                setLoading(false);
            }
        };
        void fetchBrandKit();
    }, []);

    useEffect(() => {
        return () => {
            if (pollingInterval.current) clearInterval(pollingInterval.current);
            if (messageInterval.current) clearInterval(messageInterval.current);
        };
    }, []);

    const handleGenerate = async () => {
        setGenerating(true);
        let msgIdx = 0;
        messageInterval.current = setInterval(() => {
            msgIdx = (msgIdx + 1) % POLLING_MESSAGES.length;
            setPollingMessage(POLLING_MESSAGES[msgIdx]);
        }, 3000);

        try {
            await apiFetch('/onboarding/complete', { method: 'POST' });
            const { jobId } = await postGenerateInitialWeek();

            pollingInterval.current = setInterval(async () => {
                try {
                    const job = await getGenerationJob(jobId);
                    if (job.status === 'completed') {
                        if (pollingInterval.current) clearInterval(pollingInterval.current);
                        if (messageInterval.current) clearInterval(messageInterval.current);
                        router.push('/calendar');
                    } else if (job.status === 'failed') {
                        if (pollingInterval.current) clearInterval(pollingInterval.current);
                        if (messageInterval.current) clearInterval(messageInterval.current);
                        setGenerating(false);
                        toast.error('Generation failed. You can try again from the calendar.');
                        router.push('/calendar');
                    }
                } catch {
                    if (pollingInterval.current) clearInterval(pollingInterval.current);
                    if (messageInterval.current) clearInterval(messageInterval.current);
                    setGenerating(false);
                    router.push('/calendar');
                }
            }, 2000);
        } catch {
            if (messageInterval.current) clearInterval(messageInterval.current);
            setGenerating(false);
            toast.error('Something went wrong. Please try again.');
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

    if (generating) {
        return (
            <div className="space-y-8">
                <div>
                    <p className="text-sm text-muted-foreground">Step 8 of 8</p>
                    <h1 className="mt-1 text-2xl font-semibold">Generating your first week…</h1>
                    <p className="mt-2 text-sm text-muted-foreground">This usually takes about a minute.</p>
                </div>
                <div className="flex flex-col items-center gap-4 py-12">
                    <RefreshCw className="h-10 w-10 animate-spin text-primary" />
                    <p className="text-sm text-muted-foreground">{pollingMessage}</p>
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
                        <h2 className="font-semibold text-lg">Brand summary</h2>
                    </div>

                    <div className="divide-y divide-border">
                        {brandKit.businessName && (
                            <div className="flex items-start justify-between py-3">
                                <div className="space-y-0.5">
                                    <p className="text-sm font-medium text-muted-foreground">Business name</p>
                                    <p className="text-sm">{brandKit.businessName}</p>
                                </div>
                                <button
                                    type="button"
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
                                    type="button"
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
                                    type="button"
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
                                    <p className="text-sm font-medium text-muted-foreground">Brand tone</p>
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
                                    type="button"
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
                                    <p className="text-sm font-medium text-muted-foreground">Target audience</p>
                                    <p className="text-sm">{brandKit.targetAudience}</p>
                                </div>
                                <button
                                    type="button"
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
                                    <p className="text-sm font-medium text-muted-foreground">Primary color</p>
                                    <div className="flex items-center gap-2">
                                        <span
                                            className="h-4 w-4 rounded-full border border-border"
                                            style={{ backgroundColor: brandKit.primaryColor }}
                                        />
                                        <p className="text-sm">{brandKit.primaryColor}</p>
                                    </div>
                                </div>
                                <button
                                    type="button"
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
                                    type="button"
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
                            type="button"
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
                <Button size="lg" onClick={handleGenerate} className="px-8">
                    Generate my first week
                </Button>
            </div>
        </div>
    );
}
