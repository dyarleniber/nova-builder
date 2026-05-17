'use client';

import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Label } from '@/components/ui/Label';
import { toast } from 'sonner';

const CYCLING_MESSAGES = [
    'Fetching your website...',
    'Analyzing your brand...',
    'Extracting colors and tone...',
    'Almost there...'
];

type Phase = 'input' | 'loading';

export default function Step2Page() {
    const router = useRouter();
    const [url, setUrl] = useState('');
    const [phase, setPhase] = useState<Phase>('input');
    const [error, setError] = useState<string | null>(null);
    const [cycleIndex, setCycleIndex] = useState(0);
    const cycleIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
    const pollTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

    useEffect(() => {
        return () => {
            if (cycleIntervalRef.current) clearInterval(cycleIntervalRef.current);
            if (pollTimeoutRef.current) clearTimeout(pollTimeoutRef.current);
        };
    }, []);

    const getToken = async () => {
        const tokenRes = await fetch(`${process.env.NEXT_PUBLIC_API_BASE_URL}/api/auth/token`, {
            credentials: 'include'
        });
        const { token } = (await tokenRes.json()) as { token: string };
        return token;
    };

    const saveAndProceed = async () => {
        try {
            const token = await getToken();
            await fetch(`${process.env.NEXT_PUBLIC_API_BASE_URL}/onboarding`, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
                body: JSON.stringify({
                    currentStep: 3,
                    completedSteps: [1, 2]
                })
            });
            router.push('/onboarding/step-3');
        } catch {
            toast.error('Something went wrong. Please try again.');
        }
    };

    const startPolling = (id: string) => {
        cycleIntervalRef.current = setInterval(() => {
            setCycleIndex((prev) => (prev + 1) % CYCLING_MESSAGES.length);
        }, 1500);

        const poll = async () => {
            try {
                const token = await getToken();
                const res = await fetch(`${process.env.NEXT_PUBLIC_API_BASE_URL}/onboarding/ingest-website/${id}`, {
                    headers: { Authorization: `Bearer ${token}` }
                });
                if (!res.ok) throw new Error('Poll failed');
                const data = (await res.json()) as { jobId: string; status: string; failedReason: string | null };

                if (data.status === 'completed') {
                    if (cycleIntervalRef.current) clearInterval(cycleIntervalRef.current);
                    await saveAndProceed();
                } else if (data.status === 'failed') {
                    if (cycleIntervalRef.current) clearInterval(cycleIntervalRef.current);
                    setPhase('input');
                    setError(
                        data.failedReason ?? 'Website ingestion failed. Please try a different URL or fill manually.'
                    );
                } else {
                    pollTimeoutRef.current = setTimeout(poll, 2000);
                }
            } catch {
                if (cycleIntervalRef.current) clearInterval(cycleIntervalRef.current);
                setPhase('input');
                setError('Something went wrong while processing your website. Please try again.');
            }
        };

        pollTimeoutRef.current = setTimeout(poll, 2000);
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError(null);

        if (!url.trim()) {
            setError('Please enter a URL.');
            return;
        }

        let normalizedUrl = url.trim();
        if (!/^https?:\/\//i.test(normalizedUrl)) {
            normalizedUrl = `https://${normalizedUrl}`;
        }

        setPhase('loading');
        setCycleIndex(0);

        try {
            const token = await getToken();
            const res = await fetch(`${process.env.NEXT_PUBLIC_API_BASE_URL}/onboarding/ingest-website`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
                body: JSON.stringify({ url: normalizedUrl })
            });

            if (!res.ok) throw new Error('Failed to start ingestion');

            const data = (await res.json()) as { jobId: string };
            startPolling(data.jobId);
        } catch {
            setPhase('input');
            setError('Failed to start website analysis. Please try again or fill in manually.');
        }
    };

    const handleSkip = async () => {
        try {
            const token = await getToken();
            await fetch(`${process.env.NEXT_PUBLIC_API_BASE_URL}/onboarding`, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
                body: JSON.stringify({
                    currentStep: 3,
                    completedSteps: [1, 2],
                    partialAnswers: { intakePath: 'manual' }
                })
            });
            router.push('/onboarding/step-3');
        } catch {
            toast.error('Something went wrong. Please try again.');
        }
    };

    if (phase === 'loading') {
        return (
            <div className="space-y-8">
                <div>
                    <p className="text-sm text-muted-foreground">Step 2 of 8</p>
                    <h1 className="mt-1 text-2xl font-semibold">Analyzing your website</h1>
                </div>
                <div className="flex flex-col items-center gap-6 rounded-lg border border-border bg-card p-12">
                    <div className="h-10 w-10 animate-spin rounded-full border-4 border-border border-t-primary" />
                    <p className="text-sm text-muted-foreground transition-all duration-300">
                        {CYCLING_MESSAGES[cycleIndex]}
                    </p>
                </div>
            </div>
        );
    }

    return (
        <div className="space-y-8">
            <div>
                <p className="text-sm text-muted-foreground">Step 2 of 8</p>
                <h1 className="mt-1 text-2xl font-semibold">Import from your website</h1>
                <p className="mt-2 text-sm text-muted-foreground">
                    Enter your website URL and we'll extract your brand information automatically.
                </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
                <div className="space-y-2">
                    <Label htmlFor="url">Website URL</Label>
                    <Input
                        id="url"
                        type="text"
                        placeholder="https://yourcompany.com"
                        value={url}
                        onChange={(e) => setUrl(e.target.value)}
                    />
                    {error && <p className="text-sm text-destructive">{error}</p>}
                </div>

                <Button type="submit" className="w-full">
                    Analyze website
                </Button>
            </form>

            <div className="flex items-center justify-between">
                <Button variant="ghost" onClick={() => router.push('/onboarding/step-1')}>
                    Back
                </Button>
                <button
                    onClick={handleSkip}
                    className="text-sm text-muted-foreground underline underline-offset-4 hover:text-foreground"
                >
                    Skip — fill in manually
                </button>
            </div>
        </div>
    );
}
