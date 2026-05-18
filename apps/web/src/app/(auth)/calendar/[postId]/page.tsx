import { notFound } from 'next/navigation';
import Link from 'next/link';
import { ChevronLeft } from 'lucide-react';
import { getPost } from '@/lib/api/posts';
import { PostEditor } from '@/components/calendar/PostEditor';

interface Props {
    params: Promise<{ postId: string }>;
}

export default async function PostDetailPage({ params }: Props) {
    const { postId } = await params;

    let post;
    try {
        post = await getPost(postId);
    } catch {
        notFound();
    }

    return (
        <div className="mx-auto max-w-2xl space-y-6">
            <Link
                href="/calendar"
                className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
            >
                <ChevronLeft className="h-4 w-4" />
                Back to calendar
            </Link>
            <h1 className="text-2xl font-semibold">Edit post</h1>
            <PostEditor post={post} />
        </div>
    );
}
