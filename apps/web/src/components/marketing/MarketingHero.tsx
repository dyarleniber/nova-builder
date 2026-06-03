'use client';

import Link from 'next/link';
import { ArrowRight, CheckCircle2 } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { useTranslation } from '@/lib/i18n/useTranslation';

export const MarketingHero = () => {
    const { t } = useTranslation();
    const hero = t.marketing.hero;

    return (
        <section className="overflow-hidden bg-primary text-primary-foreground">
            <div className="mx-auto grid max-w-7xl gap-12 px-4 py-24 sm:px-6 lg:grid-cols-[1.05fr_0.95fr] lg:px-8 lg:py-28">
                <div className="flex flex-col justify-center">
                    <p className="text-sm font-medium uppercase tracking-wider text-brand-accent">{hero.eyebrow}</p>
                    <h1 className="mt-6 max-w-3xl text-5xl font-semibold leading-tight [font-family:var(--font-display)] sm:text-6xl">
                        {hero.title}
                    </h1>
                    <p className="mt-6 max-w-2xl text-base leading-relaxed text-primary-foreground/80 sm:text-lg">
                        {hero.description}
                    </p>
                    <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                        <Button asChild size="lg" className="bg-brand-ivory text-brand-blue hover:bg-brand-ivory/90">
                            <Link href="/sign-in">
                                {hero.primaryCta}
                                <ArrowRight className="ml-2 h-4 w-4" aria-hidden="true" />
                            </Link>
                        </Button>
                        <Button
                            asChild
                            size="lg"
                            variant="outline"
                            className="border-primary-foreground/30 bg-transparent text-primary-foreground hover:bg-primary-foreground/10 hover:text-primary-foreground"
                        >
                            <a href="#how-it-works">{hero.secondaryCta}</a>
                        </Button>
                    </div>
                </div>

                <div className="rounded-xl border border-primary-foreground/15 bg-primary-foreground/10 p-4 shadow-md">
                    <div className="rounded-lg bg-card p-5 text-card-foreground shadow-sm">
                        <div className="flex items-center justify-between border-b border-border pb-4">
                            <div>
                                <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                                    {hero.previewEyebrow}
                                </p>
                                <h2 className="mt-1 text-lg font-semibold">{hero.previewTitle}</h2>
                            </div>
                            <span className="rounded-md bg-success px-2 py-1 text-xs font-medium text-success-foreground">
                                {hero.previewBadge}
                            </span>
                        </div>

                        <div className="mt-5 space-y-3">
                            {hero.previewItems.map((item) => (
                                <div key={item} className="flex items-center gap-3 rounded-lg border border-border p-3">
                                    <CheckCircle2 className="h-5 w-5 shrink-0 text-success" aria-hidden="true" />
                                    <span className="text-sm">{item}</span>
                                </div>
                            ))}
                        </div>

                        <div className="mt-5 rounded-lg bg-muted/40 p-4">
                            <p className="text-sm font-medium">{hero.postIdeaTitle}</p>
                            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                                {hero.postIdeaDescription}
                            </p>
                        </div>
                    </div>
                </div>
            </div>
        </section>
    );
};
