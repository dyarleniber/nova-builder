'use client';

import { useState, useCallback } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Plus, RefreshCw } from 'lucide-react';
import Link from 'next/link';
import type { PostStatus } from '@nova-builder/types';
import { PostCard } from '@/components/calendar/PostCard';
import { Button } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { getPosts } from '@/lib/api/posts';
import { postGenerateInitialWeek, postGenerateRegenerateWeek, getGenerationJob } from '@/lib/api/generation';

const STATUS_FILTERS: Array<{ label: string; value: PostStatus | '' }> = [
    { label: 'All', value: '' },
    { label: 'Needs approval', value: 'needs_approval' },
    { label: 'Approved', value: 'approved' },
    { label: 'Draft', value: 'draft' },
    { label: 'Published', value: 'published' }
];

export default function CalendarPage() {
    const queryClient = useQueryClient();
    const [statusFilter, setStatusFilter] = useState<PostStatus | ''>('');
    const [generatingJobId, setGeneratingJobId] = useState<string | null>(null);
    const [showRegenerateConfirm, setShowRegenerateConfirm] = useState(false);

    const { data: posts = [], isLoading } = useQuery({
        queryKey: ['posts', statusFilter],
        queryFn: () => getPosts(statusFilter ? { status: statusFilter } : {})
    });

    const pollJob = useCallback(
        async (jobId: string) => {
            const interval = setInterval(async () => {
                try {
                    const job = await getGenerationJob(jobId);
                    if (job.status === 'completed') {
                        clearInterval(interval);
                        setGeneratingJobId(null);
                        await queryClient.invalidateQueries({ queryKey: ['posts'] });
                        toast.success('Your posts are ready.');
                    } else if (job.status === 'failed') {
                        clearInterval(interval);
                        setGeneratingJobId(null);
                        toast.error('Generation failed. Try again?');
                    }
                } catch {
                    clearInterval(interval);
                    setGeneratingJobId(null);
                }
            }, 2000);
        },
        [queryClient]
    );

    const generateMutation = useMutation({
        mutationFn: postGenerateInitialWeek,
        onSuccess: async ({ jobId }) => {
            setGeneratingJobId(jobId);
            toast.info('Generating your first week of content…');
            await pollJob(jobId);
        },
        onError: () => toast.error("Couldn't start generation. Try again?")
    });

    const regenerateMutation = useMutation({
        mutationFn: postGenerateRegenerateWeek,
        onSuccess: async ({ jobId }) => {
            setShowRegenerateConfirm(false);
            setGeneratingJobId(jobId);
            toast.info('Regenerating your content…');
            await pollJob(jobId);
        },
        onError: () => toast.error("Couldn't regenerate. Try again?")
    });

    const isGenerating = generatingJobId !== null;

    if (isLoading) {
        return (
            <div className="space-y-6">
                <PageHeader onRegenerate={() => setShowRegenerateConfirm(true)} isGenerating={isGenerating} />
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {Array.from({ length: 6 }).map((_, i) => (
                        <div key={i} className="h-32 animate-pulse rounded-lg bg-muted" />
                    ))}
                </div>
            </div>
        );
    }

    return (
        <div className="space-y-6">
            <PageHeader onRegenerate={() => setShowRegenerateConfirm(true)} isGenerating={isGenerating} />

            {/* Filter bar */}
            <div className="flex flex-wrap gap-2">
                {STATUS_FILTERS.map(({ label, value }) => (
                    <button
                        key={value}
                        type="button"
                        onClick={() => setStatusFilter(value)}
                        className={`rounded-full px-3 py-1.5 text-xs font-medium transition-colors ${
                            statusFilter === value
                                ? 'bg-primary text-primary-foreground'
                                : 'bg-secondary text-secondary-foreground hover:bg-accent'
                        }`}
                    >
                        {label}
                    </button>
                ))}
            </div>

            {isGenerating && (
                <div className="flex items-center gap-3 rounded-lg border border-info/30 bg-info/10 px-4 py-3 text-sm text-info">
                    <RefreshCw className="h-4 w-4 animate-spin" />
                    Generating your content — this usually takes a minute…
                </div>
            )}

            {posts.length === 0 && !isGenerating ? (
                <div className="flex flex-col items-center justify-center rounded-lg border border-border bg-card py-16 text-center">
                    <p className="text-lg font-semibold">Nothing scheduled yet.</p>
                    <p className="mt-2 text-sm text-muted-foreground">
                        Generate your first week of content to get started.
                    </p>
                    <Button
                        className="mt-6"
                        onClick={() => generateMutation.mutate()}
                        disabled={generateMutation.isPending}
                    >
                        {generateMutation.isPending ? 'Starting…' : 'Generate first week'}
                    </Button>
                </div>
            ) : (
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {posts.map((post) => (
                        <PostCard key={post.id} post={post} />
                    ))}
                </div>
            )}

            <Link
                href="/compose"
                className="fixed bottom-6 right-6 flex h-14 w-14 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-lg transition-shadow hover:shadow-xl"
                aria-label="Create post"
            >
                <Plus className="h-6 w-6" />
            </Link>

            {showRegenerateConfirm && (
                <ConfirmDialog
                    title="Regenerate this week?"
                    description="All current drafts and pending posts will be replaced with fresh AI-generated content."
                    confirmLabel="Regenerate"
                    onConfirm={() => regenerateMutation.mutate()}
                    onCancel={() => setShowRegenerateConfirm(false)}
                />
            )}
        </div>
    );
}

interface PageHeaderProps {
    onRegenerate: () => void;
    isGenerating: boolean;
}

const PageHeader = ({ onRegenerate, isGenerating }: PageHeaderProps) => (
    <div className="flex items-center justify-between">
        <div>
            <h1 className="text-2xl font-semibold">Content calendar</h1>
            <p className="mt-1 text-sm text-muted-foreground">Review and approve your upcoming posts.</p>
        </div>
        <Button variant="outline" size="sm" onClick={onRegenerate} disabled={isGenerating}>
            <RefreshCw className="mr-2 h-4 w-4" />
            Regenerate week
        </Button>
    </div>
);
