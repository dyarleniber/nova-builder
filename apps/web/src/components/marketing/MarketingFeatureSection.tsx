'use client';

import { CalendarDays, Image, MessageSquareText, Sparkles } from 'lucide-react';
import { useTranslation } from '@/lib/i18n/useTranslation';

const featureIcons = [MessageSquareText, Image, CalendarDays, Sparkles];

export const MarketingFeatureSection = () => {
    const { t } = useTranslation();
    const features = t.marketing.features;

    return (
        <section id="features" className="bg-background px-4 py-24 sm:px-6 lg:px-8">
            <div className="mx-auto max-w-7xl">
                <div className="max-w-2xl">
                    <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                        {features.eyebrow}
                    </p>
                    <h2 className="mt-3 text-3xl font-semibold leading-tight text-foreground sm:text-4xl">
                        {features.title}
                    </h2>
                    <p className="mt-4 text-base leading-relaxed text-muted-foreground">{features.description}</p>
                </div>

                <div className="mt-12 grid gap-4 md:grid-cols-2">
                    {features.items.map(({ title, description }, index) => {
                        const Icon = featureIcons[index] ?? Sparkles;

                        return (
                            <article key={title} className="rounded-xl border border-border bg-card p-6 shadow-sm">
                                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-accent text-accent-foreground">
                                    <Icon className="h-5 w-5" aria-hidden="true" />
                                </div>
                                <h3 className="mt-5 text-lg font-semibold">{title}</h3>
                                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{description}</p>
                            </article>
                        );
                    })}
                </div>
            </div>
        </section>
    );
};
