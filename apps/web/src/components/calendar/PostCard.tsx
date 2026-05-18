import type { Post } from '@nova-builder/types';
import Image from 'next/image';
import Link from 'next/link';
import { PostStatusBadge } from './PostStatusBadge';

interface Props {
    post: Post;
}

export const PostCard = ({ post }: Props) => {
    const scheduledDate = post.scheduledAt ? new Date(post.scheduledAt) : null;

    return (
        <Link
            href={`/calendar/${post.id}`}
            className="block rounded-lg border border-border bg-card p-4 shadow-sm transition-shadow hover:shadow-md"
        >
            <div className="flex gap-3">
                {post.imageUrl ? (
                    <div className="relative h-16 w-16 flex-shrink-0 overflow-hidden rounded-md">
                        <Image src={post.imageUrl} alt="" fill className="object-cover" sizes="64px" />
                    </div>
                ) : (
                    <div className="flex h-16 w-16 flex-shrink-0 items-center justify-center rounded-md bg-muted">
                        <span className="text-xs text-muted-foreground">No image</span>
                    </div>
                )}
                <div className="min-w-0 flex-1">
                    <p className="line-clamp-2 text-sm text-foreground">{post.caption}</p>
                    <div className="mt-2 flex flex-wrap items-center gap-2">
                        <PostStatusBadge status={post.status} size="sm" />
                        {post.pillar && (
                            <span className="rounded-sm bg-secondary px-1.5 py-0.5 text-xs text-secondary-foreground">
                                {post.pillar}
                            </span>
                        )}
                    </div>
                    {scheduledDate && (
                        <p className="mt-1 text-xs text-muted-foreground">
                            {scheduledDate.toLocaleDateString('en-US', {
                                weekday: 'short',
                                month: 'short',
                                day: 'numeric'
                            })}
                        </p>
                    )}
                </div>
            </div>
        </Link>
    );
};
