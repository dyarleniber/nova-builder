import { redirect } from 'next/navigation';
import Link from 'next/link';
import { CheckCircle2, Circle } from 'lucide-react';
import { getMe } from '@/lib/api/me';
import { getAssets } from '@/lib/api/assets';
import { getPosts } from '@/lib/api/posts';
import { Button } from '@/components/ui/Button';

export default async function RootPage() {
    const me = await getMe().catch(() => redirect('/sign-in'));

    if (!me.onboarding.completedAt) {
        redirect('/onboarding');
    }

    const [assets, posts] = await Promise.all([
        getAssets({ limit: 1 }).catch(() => [] as Awaited<ReturnType<typeof getAssets>>),
        getPosts({ limit: 50 }).catch(() => [] as Awaited<ReturnType<typeof getPosts>>)
    ]);

    const hasUploadedAssets = assets.length > 0;
    const hasApprovedPost = posts.some((p) => p.status === 'approved' || p.status === 'published');
    const hasSharedPost = posts.some((p) => p.sharedAt !== null);

    const checklistItems = [
        { label: 'Complete brand profile', done: true },
        { label: 'Upload assets', done: hasUploadedAssets },
        { label: 'Approve your first week of content', done: hasApprovedPost },
        { label: 'Share your first post', done: hasSharedPost }
    ];

    const allDone = checklistItems.every((item) => item.done);

    if (allDone) {
        redirect('/calendar');
    }

    const completedCount = checklistItems.filter((item) => item.done).length;

    return (
        <div className="space-y-8">
            <div>
                <h1 className="text-2xl font-semibold">Welcome{me.user.name ? `, ${me.user.name}` : ''}</h1>
                <p className="mt-1 text-sm text-muted-foreground">
                    {completedCount} of {checklistItems.length} steps done. Keep going.
                </p>
            </div>

            <div className="rounded-lg border border-border bg-card p-6 shadow-sm">
                <h2 className="text-lg font-semibold">Getting started</h2>
                <ul className="mt-4 space-y-3">
                    {checklistItems.map((item) => (
                        <li key={item.label} className="flex items-center gap-3">
                            {item.done ? (
                                <CheckCircle2 className="h-5 w-5 shrink-0 text-success" aria-hidden="true" />
                            ) : (
                                <Circle className="h-5 w-5 shrink-0 text-muted-foreground" aria-hidden="true" />
                            )}
                            <span className={`text-sm ${item.done ? 'text-muted-foreground line-through' : ''}`}>
                                {item.label}
                            </span>
                        </li>
                    ))}
                </ul>
            </div>

            <div className="flex flex-wrap gap-3">
                <Link href="/calendar">
                    <Button variant="default">Go to calendar</Button>
                </Link>
                <Link href="/compose">
                    <Button variant="outline">Create a post</Button>
                </Link>
                <Link href="/brand-kit">
                    <Button variant="outline">Brand kit</Button>
                </Link>
            </div>
        </div>
    );
}
