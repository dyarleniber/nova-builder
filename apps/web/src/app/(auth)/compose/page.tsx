'use client';

import { useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import Link from 'next/link';
import type { Post } from '@nova-builder/types';
import { postGenerateOnDemand, postGenerateOnDemandVariants, postGenerationFeedback } from '@/lib/api/generation';
import { updatePostStatus, patchPost } from '@/lib/api/posts';
import { getAssets } from '@/lib/api/assets';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Label } from '@/components/ui/Label';
import { PostStatusBadge } from '@/components/calendar/PostStatusBadge';

type Step = 'start' | 'pick' | 'edit' | 'schedule';

interface StartingPoint {
    type: 'template' | 'prompt' | 'asset';
    label: string;
    description: string;
}

const STARTING_POINTS: StartingPoint[] = [
    {
        type: 'template',
        label: 'Pick a template',
        description: 'Choose from ready-made post formats — announcements, promotions, tips, and more.'
    },
    {
        type: 'prompt',
        label: 'Describe what I want',
        description: 'Type what this post should be about and AI will write it in your brand voice.'
    },
    {
        type: 'asset',
        label: 'Start from a photo',
        description: 'Pick one of your photos and AI will write the perfect caption for it.'
    }
];

export default function ComposePage() {
    const router = useRouter();
    const queryClient = useQueryClient();
    const [step, setStep] = useState<Step>('start');
    const [promptText, setPromptText] = useState('');
    const [selectedAssetId, setSelectedAssetId] = useState<string | null>(null);
    const [variants, setVariants] = useState<Post[]>([]);
    const [selectedVariant, setSelectedVariant] = useState<Post | null>(null);
    const [scheduledAt, setScheduledAt] = useState('');

    const { data: assets = [] } = useQuery({
        queryKey: ['assets'],
        queryFn: () => getAssets({}),
        enabled: step === 'start'
    });

    const generateMutation = useMutation({
        mutationFn: postGenerateOnDemand,
        onSuccess: (result) => {
            setVariants(result);
            setStep('pick');
        },
        onError: () => toast.error("Couldn't generate. Try again?")
    });

    const variantsMutation = useMutation({
        mutationFn: ({ draftId, feedbackNote }: { draftId: string; feedbackNote?: string }) =>
            postGenerateOnDemandVariants(draftId, feedbackNote),
        onSuccess: (result) => setVariants(result),
        onError: () => toast.error("Couldn't generate more variants. Try again?")
    });

    const scheduleMutation = useMutation({
        mutationFn: async ({ postId, scheduleAt }: { postId: string; scheduleAt: string | null }) => {
            if (scheduleAt) {
                await patchPost(postId, { scheduledAt: scheduleAt });
            }
            return updatePostStatus(postId, 'approve');
        },
        onSuccess: async () => {
            await queryClient.invalidateQueries({ queryKey: ['posts'] });
            toast.success('Post scheduled!');
            router.push('/calendar');
        },
        onError: () => toast.error("Couldn't schedule. Try again?")
    });

    const saveDraftMutation = useMutation({
        mutationFn: (postId: string) => updatePostStatus(postId, 'draft'),
        onSuccess: async () => {
            await queryClient.invalidateQueries({ queryKey: ['posts'] });
            toast.success('Saved as draft.');
            router.push('/calendar');
        },
        onError: () => toast.error("Couldn't save. Try again?")
    });

    const handleStartingPoint = useCallback(
        (type: StartingPoint['type']) => {
            if (type === 'template') {
                router.push('/compose/templates');
                return;
            }
            if (type === 'prompt') {
                if (!promptText.trim()) {
                    toast.error('Please describe what you want first.');
                    return;
                }
                generateMutation.mutate({ type: 'prompt', text: promptText.trim(), variantCount: 3 });
                return;
            }
            if (type === 'asset') {
                if (!selectedAssetId) {
                    toast.error('Please pick a photo first.');
                    return;
                }
                generateMutation.mutate({ type: 'asset', assetId: selectedAssetId, variantCount: 3 });
            }
        },
        [promptText, selectedAssetId, generateMutation, router]
    );

    const handlePickVariant = useCallback(
        (variant: Post) => {
            setSelectedVariant(variant);
            setStep('edit');
            // Signal feedback for un-picked variants
            variants
                .filter((v) => v.id !== variant.id)
                .forEach((v) => {
                    postGenerationFeedback(v.id, 'rejected').catch(() => null);
                });
        },
        [variants]
    );

    const handleMoreVariants = useCallback(() => {
        const firstId = variants[0]?.id;
        if (!firstId) return;
        variantsMutation.mutate({ draftId: firstId });
    }, [variants, variantsMutation]);

    if (step === 'start') {
        return (
            <div className="mx-auto max-w-2xl space-y-8">
                <StepHeader step={1} title="Create a post" subtitle="How would you like to start?" />

                <div className="space-y-4">
                    {STARTING_POINTS.map((sp) => (
                        <div key={sp.type} className="rounded-lg border border-border bg-card p-4">
                            <p className="font-semibold">{sp.label}</p>
                            <p className="mt-1 text-sm text-muted-foreground">{sp.description}</p>

                            {sp.type === 'prompt' && (
                                <textarea
                                    value={promptText}
                                    onChange={(e) => setPromptText(e.target.value)}
                                    placeholder="e.g. Post about our new summer menu launching Monday…"
                                    rows={3}
                                    className="mt-3 w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-ring"
                                />
                            )}

                            {sp.type === 'asset' && (
                                <div className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-4">
                                    {assets.slice(0, 8).map((asset) => (
                                        <button
                                            key={asset.id}
                                            type="button"
                                            onClick={() => setSelectedAssetId(asset.id)}
                                            className={`aspect-square overflow-hidden rounded-md border-2 transition-colors ${
                                                selectedAssetId === asset.id ? 'border-primary' : 'border-transparent'
                                            }`}
                                        >
                                            {asset.publicUrl ? (
                                                <img
                                                    src={asset.publicUrl}
                                                    alt={asset.filename}
                                                    className="h-full w-full object-cover"
                                                />
                                            ) : (
                                                <div className="flex h-full w-full items-center justify-center bg-muted text-xs text-muted-foreground">
                                                    {asset.category}
                                                </div>
                                            )}
                                        </button>
                                    ))}
                                </div>
                            )}

                            <Button
                                className="mt-3"
                                size="sm"
                                onClick={() => handleStartingPoint(sp.type)}
                                disabled={generateMutation.isPending}
                            >
                                {generateMutation.isPending
                                    ? 'Generating…'
                                    : sp.type === 'template'
                                      ? 'Browse templates'
                                      : 'Generate'}
                            </Button>
                        </div>
                    ))}
                </div>
            </div>
        );
    }

    if (step === 'pick') {
        return (
            <div className="mx-auto max-w-2xl space-y-6">
                <StepHeader
                    step={2}
                    title="Pick a variant"
                    subtitle="Choose the one you like best, or generate more."
                />

                <div className="space-y-4">
                    {variants.map((variant, i) => (
                        <div key={variant.id} className="rounded-lg border border-border bg-card p-4">
                            <p className="mb-2 text-xs font-medium text-muted-foreground">Option {i + 1}</p>
                            <p className="text-sm leading-relaxed">{variant.caption}</p>
                            {variant.hashtags.length > 0 && (
                                <p className="mt-2 text-xs text-primary">
                                    {variant.hashtags.map((h) => `#${h}`).join(' ')}
                                </p>
                            )}
                            <Button className="mt-3" size="sm" onClick={() => handlePickVariant(variant)}>
                                Use this one
                            </Button>
                        </div>
                    ))}
                </div>

                <div className="flex gap-3">
                    <Button variant="outline" onClick={handleMoreVariants} disabled={variantsMutation.isPending}>
                        {variantsMutation.isPending ? 'Generating…' : 'Generate more options'}
                    </Button>
                    <Button variant="ghost" onClick={() => setStep('start')}>
                        Start over
                    </Button>
                </div>
            </div>
        );
    }

    if (step === 'edit' && selectedVariant) {
        return (
            <div className="mx-auto max-w-2xl space-y-6">
                <StepHeader
                    step={3}
                    title="Refine your post"
                    subtitle="Edit the caption and hashtags before scheduling."
                />

                <div className="rounded-lg border border-border bg-card p-4">
                    <PostStatusBadge status={selectedVariant.status} />
                    <textarea
                        defaultValue={selectedVariant.caption}
                        rows={6}
                        className="mt-3 w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-ring"
                        onBlur={async (e) => {
                            await patchPost(selectedVariant.id, { caption: e.target.value }).catch(() => null);
                        }}
                    />
                    <p className="mt-1 text-right text-xs text-muted-foreground">
                        {selectedVariant.caption.length} / 2200
                    </p>
                </div>

                <Button onClick={() => setStep('schedule')}>Continue to schedule</Button>
            </div>
        );
    }

    if (step === 'schedule' && selectedVariant) {
        return (
            <div className="mx-auto max-w-md space-y-6">
                <StepHeader step={4} title="Schedule or save" subtitle="Choose when this post goes out." />

                <div className="space-y-4">
                    <div className="space-y-2">
                        <Label htmlFor="scheduledAt">Schedule for (optional)</Label>
                        <Input
                            id="scheduledAt"
                            type="datetime-local"
                            value={scheduledAt}
                            onChange={(e) => setScheduledAt(e.target.value)}
                        />
                    </div>

                    <div className="flex flex-col gap-3">
                        <Button
                            onClick={() =>
                                scheduleMutation.mutate({
                                    postId: selectedVariant.id,
                                    scheduleAt: scheduledAt ? new Date(scheduledAt).toISOString() : null
                                })
                            }
                            disabled={scheduleMutation.isPending}
                        >
                            {scheduleMutation.isPending
                                ? 'Scheduling…'
                                : scheduledAt
                                  ? 'Approve & schedule'
                                  : 'Approve now'}
                        </Button>
                        <Button
                            variant="outline"
                            onClick={() => saveDraftMutation.mutate(selectedVariant.id)}
                            disabled={saveDraftMutation.isPending}
                        >
                            Save as draft
                        </Button>
                        <Link href="/calendar" className="text-center text-sm text-muted-foreground hover:underline">
                            Cancel
                        </Link>
                    </div>
                </div>
            </div>
        );
    }

    return null;
}

interface StepHeaderProps {
    step: number;
    title: string;
    subtitle: string;
}

const StepHeader = ({ step, title, subtitle }: StepHeaderProps) => (
    <div>
        <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Step {step} of 4</p>
        <h1 className="mt-1 text-2xl font-semibold">{title}</h1>
        <p className="mt-1 text-sm text-muted-foreground">{subtitle}</p>
    </div>
);
