import Link from 'next/link';
import { getStrategy, listImportantDates } from '@/lib/api/strategy';
import { Button } from '@/components/ui/Button';

const CADENCE_LABELS: Record<string, string> = {
    daily: 'Every day',
    '3x_week': '3 times a week',
    '2x_week': '2 times a week',
    weekly: 'Once a week'
};

const GOAL_LABELS: Record<string, string> = {
    awareness: 'Awareness',
    engagement: 'Engagement',
    leads: 'Leads',
    sales: 'Sales',
    retention: 'Retention'
};

const PLATFORM_LABELS: Record<string, string> = {
    instagram: 'Instagram',
    facebook: 'Facebook',
    linkedin: 'LinkedIn',
    twitter: 'Twitter / X',
    tiktok: 'TikTok'
};

const DATE_TYPE_LABELS: Record<string, string> = {
    promote: 'Promote',
    celebrate: 'Celebrate',
    remind: 'Reminder'
};

export default async function StrategyPage() {
    const [strategy, dates] = await Promise.all([getStrategy(), listImportantDates()]);

    return (
        <div className="space-y-8">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-2xl font-semibold">Strategy</h1>
                    <p className="mt-1 text-sm text-muted-foreground">
                        Your content plan — cadence, goals, platforms, and pillars.
                    </p>
                </div>
                <Link href="/onboarding/step-7">
                    <Button variant="outline" size="sm">
                        Edit strategy
                    </Button>
                </Link>
            </div>

            <div className="grid gap-6 sm:grid-cols-2">
                <div className="rounded-lg border border-border bg-card p-6 shadow-sm">
                    <h2 className="text-lg font-semibold">Posting cadence</h2>
                    <p className="mt-3 text-base">
                        {strategy.cadence ? (CADENCE_LABELS[strategy.cadence] ?? strategy.cadence) : 'Not set'}
                    </p>
                </div>

                <div className="rounded-lg border border-border bg-card p-6 shadow-sm">
                    <h2 className="text-lg font-semibold">Platforms</h2>
                    {strategy.platforms.length > 0 ? (
                        <ul className="mt-3 flex flex-wrap gap-2">
                            {strategy.platforms.map((p) => (
                                <li
                                    key={p}
                                    className="rounded-md bg-secondary px-2.5 py-1 text-sm text-secondary-foreground"
                                >
                                    {PLATFORM_LABELS[p] ?? p}
                                </li>
                            ))}
                        </ul>
                    ) : (
                        <p className="mt-3 text-sm text-muted-foreground">No platforms selected.</p>
                    )}
                </div>

                <div className="rounded-lg border border-border bg-card p-6 shadow-sm">
                    <h2 className="text-lg font-semibold">Goals</h2>
                    {strategy.goals.length > 0 ? (
                        <ul className="mt-3 flex flex-wrap gap-2">
                            {strategy.goals.map((g) => (
                                <li
                                    key={g}
                                    className="rounded-md bg-secondary px-2.5 py-1 text-sm text-secondary-foreground"
                                >
                                    {GOAL_LABELS[g] ?? g}
                                </li>
                            ))}
                        </ul>
                    ) : (
                        <p className="mt-3 text-sm text-muted-foreground">No goals selected.</p>
                    )}
                </div>

                {strategy.targetAudience && (
                    <div className="rounded-lg border border-border bg-card p-6 shadow-sm">
                        <h2 className="text-lg font-semibold">Target audience</h2>
                        <p className="mt-3 text-sm">{strategy.targetAudience}</p>
                    </div>
                )}
            </div>

            {strategy.pillars.length > 0 && (
                <div className="rounded-lg border border-border bg-card p-6 shadow-sm">
                    <h2 className="text-lg font-semibold">Content pillars</h2>
                    <ul className="mt-4 divide-y divide-border">
                        {strategy.pillars.map((pillar) => (
                            <li key={pillar.name} className="flex items-center justify-between py-3">
                                <div>
                                    <p className="text-sm font-medium">{pillar.name}</p>
                                    {pillar.description && (
                                        <p className="text-sm text-muted-foreground">{pillar.description}</p>
                                    )}
                                </div>
                                <span className="ml-4 text-sm font-medium tabular-nums">{pillar.percentage}%</span>
                            </li>
                        ))}
                    </ul>
                </div>
            )}

            <div className="rounded-lg border border-border bg-card p-6 shadow-sm">
                <div className="flex items-center justify-between">
                    <h2 className="text-lg font-semibold">Important dates</h2>
                    <Link href="/strategy/dates">
                        <Button variant="outline" size="sm">
                            Manage dates
                        </Button>
                    </Link>
                </div>
                {dates.length > 0 ? (
                    <ul className="mt-4 divide-y divide-border">
                        {dates.map((d) => (
                            <li key={d.id} className="flex items-center justify-between py-3">
                                <div>
                                    <p className="text-sm font-medium">{d.label}</p>
                                    <p className="text-sm text-muted-foreground">
                                        {new Date(d.date).toLocaleDateString(undefined, {
                                            year: 'numeric',
                                            month: 'long',
                                            day: 'numeric'
                                        })}
                                    </p>
                                </div>
                                <span className="ml-4 rounded-sm bg-secondary px-2 py-0.5 text-xs text-secondary-foreground">
                                    {DATE_TYPE_LABELS[d.type] ?? d.type}
                                </span>
                            </li>
                        ))}
                    </ul>
                ) : (
                    <p className="mt-4 text-sm text-muted-foreground">
                        No important dates yet.{' '}
                        <Link href="/strategy/dates" className="text-primary hover:underline">
                            Add one
                        </Link>{' '}
                        to let AI plan around them.
                    </p>
                )}
            </div>
        </div>
    );
}
