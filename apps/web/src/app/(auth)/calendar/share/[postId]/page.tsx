'use client';

import { use, useState } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import { toast } from 'sonner';
import { ChevronLeft, Copy, Download, CheckCircle } from 'lucide-react';
import Link from 'next/link';
import { Button } from '@/components/ui/Button';
import { getPost, markPostShared } from '@/lib/api/posts';

interface Props {
    params: Promise<{ postId: string }>;
}

export default function SharePostPage({ params }: Props) {
    const { postId } = use(params);
    const router = useRouter();
    const [captionCopied, setCaptionCopied] = useState(false);

    const { data: post, isLoading } = useQuery({
        queryKey: ['post', postId],
        queryFn: () => getPost(postId)
    });

    const markSharedMutation = useMutation({
        mutationFn: () => markPostShared(postId),
        onSuccess: () => {
            toast.success('Post marked as published.');
            router.push('/calendar');
        },
        onError: () => toast.error("Couldn't update post status. Try again?")
    });

    const handleCopyCaption = async () => {
        if (!post) return;
        const fullCaption = `${post.caption}\n\n${post.hashtags.map((h) => `#${h}`).join(' ')}`;
        await navigator.clipboard.writeText(fullCaption);
        setCaptionCopied(true);
        toast.success('Caption copied.');
        setTimeout(() => setCaptionCopied(false), 3000);
    };

    const handleDownloadImage = () => {
        if (!post?.imageUrl) return;
        const a = document.createElement('a');
        a.href = post.imageUrl;
        a.download = `post-${postId}.jpg`;
        a.click();
    };

    if (isLoading || !post) {
        return (
            <div className="flex items-center justify-center py-20">
                <div className="h-8 w-8 animate-spin rounded-full border-4 border-border border-t-primary" />
            </div>
        );
    }

    return (
        <div className="mx-auto max-w-lg space-y-6">
            <Link
                href={`/calendar/${postId}`}
                className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
            >
                <ChevronLeft className="h-4 w-4" />
                Back to post
            </Link>

            <div>
                <h1 className="text-2xl font-semibold">Share to Instagram</h1>
                <p className="mt-1 text-sm text-muted-foreground">
                    Follow these steps to post directly from the Instagram app.
                </p>
            </div>

            {/* Image preview */}
            <div className="relative aspect-square w-full overflow-hidden rounded-lg bg-muted">
                {post.imageUrl ? (
                    <Image
                        src={post.imageUrl}
                        alt="Post image"
                        fill
                        className="object-cover"
                        sizes="(max-width: 640px) 100vw, 512px"
                    />
                ) : (
                    <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
                        No image
                    </div>
                )}
            </div>

            {/* Step-by-step instructions */}
            <ol className="space-y-4 text-sm">
                <li className="flex gap-3">
                    <span className="flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-full bg-primary text-xs font-semibold text-primary-foreground">
                        1
                    </span>
                    <div className="pt-0.5">
                        <p className="font-medium">Download the image</p>
                        <p className="text-muted-foreground">Save it to your phone's camera roll.</p>
                        {post.imageUrl && (
                            <Button variant="outline" size="sm" className="mt-2" onClick={handleDownloadImage}>
                                <Download className="mr-1.5 h-3.5 w-3.5" />
                                Download image
                            </Button>
                        )}
                    </div>
                </li>

                <li className="flex gap-3">
                    <span className="flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-full bg-primary text-xs font-semibold text-primary-foreground">
                        2
                    </span>
                    <div className="pt-0.5">
                        <p className="font-medium">Copy the caption</p>
                        <p className="text-muted-foreground">Paste it when creating the post in Instagram.</p>
                        <div className="mt-2 rounded-md border border-border bg-muted/40 p-3 text-sm">
                            <p className="whitespace-pre-wrap">{post.caption}</p>
                            {post.hashtags.length > 0 && (
                                <p className="mt-2 text-muted-foreground">
                                    {post.hashtags.map((h) => `#${h}`).join(' ')}
                                </p>
                            )}
                        </div>
                        <Button variant="outline" size="sm" className="mt-2" onClick={handleCopyCaption}>
                            {captionCopied ? (
                                <>
                                    <CheckCircle className="mr-1.5 h-3.5 w-3.5 text-success" />
                                    Copied
                                </>
                            ) : (
                                <>
                                    <Copy className="mr-1.5 h-3.5 w-3.5" />
                                    Copy caption
                                </>
                            )}
                        </Button>
                    </div>
                </li>

                <li className="flex gap-3">
                    <span className="flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-full bg-primary text-xs font-semibold text-primary-foreground">
                        3
                    </span>
                    <div className="pt-0.5">
                        <p className="font-medium">Open Instagram and create the post</p>
                        <p className="text-muted-foreground">Select the image, paste the caption, and publish.</p>
                    </div>
                </li>
            </ol>

            <div className="border-t border-border pt-4">
                <p className="mb-3 text-sm text-muted-foreground">Once you've posted it on Instagram:</p>
                <Button
                    className="w-full"
                    onClick={() => markSharedMutation.mutate()}
                    disabled={markSharedMutation.isPending}
                >
                    {markSharedMutation.isPending ? 'Updating…' : 'I posted it'}
                </Button>
            </div>
        </div>
    );
}
