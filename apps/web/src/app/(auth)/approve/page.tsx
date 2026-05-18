'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { CheckCircle, XCircle, Pencil, ChevronLeft, ChevronRight } from 'lucide-react';
import Link from 'next/link';
import { getPosts } from '@/lib/api/posts';
import { updatePostStatus, bulkApprovePosts } from '@/lib/api/posts';
import { Button } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';

export default function ApprovePage() {
    const queryClient = useQueryClient();
    const router = useRouter();
    const [cursor, setCursor] = useState(0);
    const [showApproveAllConfirm, setShowApproveAllConfirm] = useState(false);

    const { data: posts = [], isLoading } = useQuery({
        queryKey: ['posts', 'needs_approval'],
        queryFn: () => getPosts({ status: 'needs_approval' })
    });

    const approveMutation = useMutation({
        mutationFn: (postId: string) => updatePostStatus(postId, 'approve'),
        onSuccess: async () => {
            await queryClient.invalidateQueries({ queryKey: ['posts'] });
            toast.success('Approved!');
            setCursor((c) => Math.min(c, posts.length - 2));
        },
        onError: () => toast.error("Couldn't approve. Try again?")
    });

    const rejectMutation = useMutation({
        mutationFn: (postId: string) => updatePostStatus(postId, 'reject'),
        onSuccess: async () => {
            await queryClient.invalidateQueries({ queryKey: ['posts'] });
            toast.success('Rejected.');
            setCursor((c) => Math.min(c, posts.length - 2));
        },
        onError: () => toast.error("Couldn't reject. Try again?")
    });

    const bulkApproveMutation = useMutation({
        mutationFn: () => bulkApprovePosts({ postIds: posts.map((p) => p.id) }),
        onSuccess: async () => {
            await queryClient.invalidateQueries({ queryKey: ['posts'] });
            setShowApproveAllConfirm(false);
            toast.success(`${posts.length} posts approved!`);
            router.push('/calendar');
        },
        onError: () => toast.error("Couldn't approve all. Try again?")
    });

    if (isLoading) {
        return (
            <div className="space-y-6">
                <ApprovePageHeader count={0} onApproveAll={() => {}} />
                <div className="h-64 animate-pulse rounded-lg bg-muted" />
            </div>
        );
    }

    const pending = posts.filter((p) => p.status === 'needs_approval');

    if (pending.length === 0) {
        return (
            <div className="flex flex-col items-center justify-center py-24 text-center">
                <CheckCircle className="mb-4 h-12 w-12 text-success" />
                <h2 className="text-xl font-semibold">All caught up!</h2>
                <p className="mt-2 text-sm text-muted-foreground">No posts waiting for your approval.</p>
                <Link href="/calendar">
                    <Button className="mt-6" variant="outline">
                        Back to calendar
                    </Button>
                </Link>
            </div>
        );
    }

    const currentPost = pending[cursor];
    const hasPrev = cursor > 0;
    const hasNext = cursor < pending.length - 1;
    const isActing = approveMutation.isPending || rejectMutation.isPending;

    return (
        <div className="mx-auto max-w-lg space-y-6">
            <ApprovePageHeader count={pending.length} onApproveAll={() => setShowApproveAllConfirm(true)} />

            {/* Post card */}
            <div className="overflow-hidden rounded-xl border border-border bg-card shadow-sm">
                {currentPost?.imageUrl && (
                    <img src={currentPost.imageUrl} alt="Post image" className="aspect-square w-full object-cover" />
                )}
                {!currentPost?.imageUrl && (
                    <div className="flex aspect-square w-full items-center justify-center bg-muted text-sm text-muted-foreground">
                        No image
                    </div>
                )}

                <div className="p-4">
                    <p className="text-sm leading-relaxed">{currentPost?.caption}</p>
                    {currentPost?.hashtags && currentPost.hashtags.length > 0 && (
                        <p className="mt-2 text-xs text-primary">
                            {currentPost.hashtags.map((h) => `#${h}`).join(' ')}
                        </p>
                    )}
                    {currentPost?.scheduledAt && (
                        <p className="mt-3 text-xs text-muted-foreground">
                            Scheduled: {new Date(currentPost.scheduledAt).toLocaleString()}
                        </p>
                    )}
                </div>
            </div>

            {/* Action buttons */}
            <div className="flex items-center gap-3">
                <Button
                    variant="destructive"
                    className="flex-1"
                    onClick={() => currentPost && rejectMutation.mutate(currentPost.id)}
                    disabled={isActing || !currentPost}
                >
                    <XCircle className="mr-2 h-4 w-4" />
                    Reject
                </Button>
                <Link
                    href={`/calendar/${currentPost?.id ?? ''}`}
                    className="flex h-9 w-9 items-center justify-center rounded-md border border-input bg-background shadow-sm hover:bg-accent"
                    aria-label="Edit post"
                >
                    <Pencil className="h-4 w-4" />
                </Link>
                <Button
                    className="flex-1"
                    onClick={() => currentPost && approveMutation.mutate(currentPost.id)}
                    disabled={isActing || !currentPost}
                >
                    <CheckCircle className="mr-2 h-4 w-4" />
                    Approve
                </Button>
            </div>

            {/* Pagination */}
            <div className="flex items-center justify-between text-sm text-muted-foreground">
                <button
                    type="button"
                    onClick={() => setCursor((c) => c - 1)}
                    disabled={!hasPrev}
                    className="flex items-center gap-1 disabled:opacity-40"
                >
                    <ChevronLeft className="h-4 w-4" />
                    Previous
                </button>
                <span>
                    {cursor + 1} of {pending.length}
                </span>
                <button
                    type="button"
                    onClick={() => setCursor((c) => c + 1)}
                    disabled={!hasNext}
                    className="flex items-center gap-1 disabled:opacity-40"
                >
                    Next
                    <ChevronRight className="h-4 w-4" />
                </button>
            </div>

            {showApproveAllConfirm && (
                <ConfirmDialog
                    title={`Approve all ${pending.length} posts?`}
                    description="All posts waiting for approval will be marked as approved."
                    confirmLabel="Approve all"
                    onConfirm={() => bulkApproveMutation.mutate()}
                    onCancel={() => setShowApproveAllConfirm(false)}
                />
            )}
        </div>
    );
}

interface ApprovePageHeaderProps {
    count: number;
    onApproveAll: () => void;
}

const ApprovePageHeader = ({ count, onApproveAll }: ApprovePageHeaderProps) => (
    <div className="flex items-center justify-between">
        <div>
            <h1 className="text-2xl font-semibold">Approve posts</h1>
            <p className="mt-1 text-sm text-muted-foreground">
                {count > 0 ? `${count} posts waiting for your review.` : 'Review posts before they go out.'}
            </p>
        </div>
        {count > 1 && (
            <Button variant="outline" size="sm" onClick={onApproveAll}>
                Approve all
            </Button>
        )}
    </div>
);
