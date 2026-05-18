'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import type { Post } from '@nova-builder/types';
import Image from 'next/image';
import { toast } from 'sonner';
import { PostStatusBadge } from './PostStatusBadge';
import { Button } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { patchPost, updatePostStatus, deletePost, markPostShared } from '@/lib/api/posts';
import { postRewriteCaption, postGenerateImage } from '@/lib/api/generation';

interface Props {
    post: Post;
}

export const PostEditor = ({ post: initialPost }: Props) => {
    const router = useRouter();
    const [post, setPost] = useState(initialPost);
    const [caption, setCaption] = useState(initialPost.caption);
    const [hashtags, setHashtags] = useState(initialPost.hashtags.join(' '));
    const [rewriteInstruction, setRewriteInstruction] = useState('');
    const [saving, setSaving] = useState(false);
    const [rewriting, setRewriting] = useState(false);
    const [generatingImage, setGeneratingImage] = useState(false);
    const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

    const isDirty = caption !== post.caption || hashtags !== post.hashtags.join(' ');
    const charCount = caption.length;
    const charLimit = 2200;

    const handleSave = async () => {
        setSaving(true);
        try {
            const updated = await patchPost(post.id, {
                caption,
                hashtags: hashtags
                    .split(/\s+/)
                    .map((t) => t.replace(/^#/, '').trim())
                    .filter(Boolean)
            });
            setPost(updated);
            toast.success('Saved.');
        } catch {
            toast.error("Couldn't save. Try again?");
        } finally {
            setSaving(false);
        }
    };

    const handleStatusAction = async (action: 'approve' | 'reject' | 'draft' | 'unschedule') => {
        try {
            if (isDirty) await handleSave();
            const updated = await updatePostStatus(post.id, action);
            setPost(updated);
            const messages = {
                approve: 'Post approved.',
                reject: 'Post moved to draft.',
                draft: 'Post saved as draft.',
                unschedule: 'Post unscheduled.'
            };
            toast.success(messages[action]);
        } catch {
            toast.error("Couldn't update status. Try again?");
        }
    };

    const handleRewrite = async () => {
        if (!rewriteInstruction.trim()) return;
        setRewriting(true);
        try {
            const updated = await postRewriteCaption(post.id, rewriteInstruction);
            setPost(updated);
            setCaption(updated.caption);
            setHashtags(updated.hashtags.join(' '));
            setRewriteInstruction('');
            toast.success('Caption rewritten.');
        } catch {
            toast.error("Couldn't rewrite caption. Try again?");
        } finally {
            setRewriting(false);
        }
    };

    const handleGenerateImage = async () => {
        setGeneratingImage(true);
        try {
            const updated = await postGenerateImage(post.id);
            setPost(updated);
            toast.success('New image generated.');
        } catch {
            toast.error("Couldn't generate image. Try again?");
        } finally {
            setGeneratingImage(false);
        }
    };

    const handleDelete = async () => {
        try {
            await deletePost(post.id);
            toast.success('Post deleted.');
            router.push('/calendar');
        } catch {
            toast.error("Couldn't delete post. Try again?");
        }
    };

    const handleMarkShared = async () => {
        try {
            const updated = await markPostShared(post.id);
            setPost(updated);
            toast.success('Post marked as published.');
        } catch {
            toast.error("Couldn't mark post as published. Try again?");
        }
    };

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                    <PostStatusBadge status={post.status} />
                    {post.pillar && (
                        <span className="rounded-sm bg-secondary px-2 py-0.5 text-xs text-secondary-foreground">
                            {post.pillar}
                        </span>
                    )}
                </div>
                {post.scheduledAt && (
                    <p className="text-sm text-muted-foreground">
                        {new Date(post.scheduledAt).toLocaleDateString('en-US', {
                            weekday: 'long',
                            month: 'long',
                            day: 'numeric'
                        })}
                    </p>
                )}
            </div>

            {/* Image */}
            <div className="relative aspect-square w-full overflow-hidden rounded-lg bg-muted">
                {post.imageUrl ? (
                    <Image
                        src={post.imageUrl}
                        alt="Post image"
                        fill
                        className="object-cover"
                        sizes="(max-width: 768px) 100vw, 560px"
                    />
                ) : (
                    <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
                        No image
                    </div>
                )}
            </div>
            <Button variant="outline" size="sm" onClick={handleGenerateImage} disabled={generatingImage}>
                {generatingImage ? 'Generating image…' : 'Regenerate image'}
            </Button>

            {/* Caption editor */}
            <div className="space-y-2">
                <div className="flex items-center justify-between">
                    <label className="text-sm font-medium">Caption</label>
                    <span className={`text-xs ${charCount > charLimit ? 'text-destructive' : 'text-muted-foreground'}`}>
                        {charCount} / {charLimit}
                    </span>
                </div>
                <textarea
                    className="w-full resize-none rounded-md border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                    rows={6}
                    value={caption}
                    onChange={(e) => setCaption(e.target.value)}
                />
            </div>

            {/* Hashtags */}
            <div className="space-y-2">
                <label className="text-sm font-medium">Hashtags</label>
                <input
                    className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                    value={hashtags}
                    onChange={(e) => setHashtags(e.target.value)}
                    placeholder="#smallbusiness #community"
                />
                <p className="text-xs text-muted-foreground">Separate with spaces. The # is optional.</p>
            </div>

            {/* AI rewrite */}
            <div className="rounded-lg border border-border bg-muted/40 p-4 space-y-3">
                <p className="text-sm font-medium">Rewrite with AI</p>
                <textarea
                    className="w-full resize-none rounded-md border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                    rows={2}
                    value={rewriteInstruction}
                    onChange={(e) => setRewriteInstruction(e.target.value)}
                    placeholder="Make it shorter, add a call to action…"
                />
                <Button
                    variant="outline"
                    size="sm"
                    onClick={handleRewrite}
                    disabled={rewriting || !rewriteInstruction.trim()}
                >
                    {rewriting ? 'Rewriting…' : 'Rewrite caption'}
                </Button>
            </div>

            {/* Actions */}
            <div className="flex flex-wrap gap-2 border-t border-border pt-4">
                {isDirty && (
                    <Button onClick={handleSave} disabled={saving}>
                        {saving ? 'Saving…' : 'Save changes'}
                    </Button>
                )}
                {post.status === 'needs_approval' && (
                    <Button onClick={() => void handleStatusAction('approve')}>Approve</Button>
                )}
                {post.status === 'approved' && (
                    <Button variant="secondary" onClick={() => void handleStatusAction('draft')}>
                        Unapprove
                    </Button>
                )}
                {(post.status === 'needs_approval' || post.status === 'approved') && (
                    <Button variant="secondary" onClick={() => void handleStatusAction('reject')}>
                        Reject
                    </Button>
                )}
                {post.status === 'approved' && (
                    <Button variant="outline" onClick={handleMarkShared}>
                        Mark as shared
                    </Button>
                )}
                <Button variant="destructive" onClick={() => setShowDeleteConfirm(true)} className="ml-auto">
                    Delete
                </Button>
            </div>

            {/* Revision history */}
            {post.revisions.length > 0 && (
                <details className="rounded-lg border border-border">
                    <summary className="cursor-pointer px-4 py-3 text-sm font-medium">
                        Revision history ({post.revisions.length})
                    </summary>
                    <ul className="divide-y divide-border">
                        {[...post.revisions].reverse().map((rev) => (
                            <li key={rev.id} className="px-4 py-3">
                                <div className="flex items-center justify-between text-xs text-muted-foreground mb-1">
                                    <span className="capitalize">{rev.editedBy}</span>
                                    <span>{new Date(rev.editedAt).toLocaleString()}</span>
                                </div>
                                <p className="text-sm line-clamp-2">{rev.caption}</p>
                            </li>
                        ))}
                    </ul>
                </details>
            )}

            {showDeleteConfirm && (
                <ConfirmDialog
                    title="Delete this post?"
                    description="This can't be undone. The draft will be permanently removed."
                    confirmLabel="Delete post"
                    onConfirm={handleDelete}
                    onCancel={() => setShowDeleteConfirm(false)}
                />
            )}
        </div>
    );
};
