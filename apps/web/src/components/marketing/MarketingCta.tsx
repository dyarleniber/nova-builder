'use client';

import Link from 'next/link';
import { Button } from '@/components/ui/Button';
import { useTranslation } from '@/lib/i18n/useTranslation';

export const MarketingCta = () => {
    const { t } = useTranslation();
    const cta = t.marketing.cta;

    return (
        <section id="ready" className="bg-background px-4 py-24 sm:px-6 lg:px-8">
            <div className="mx-auto max-w-4xl rounded-xl border border-border bg-primary p-8 text-center text-primary-foreground shadow-sm sm:p-12">
                <p className="text-xs font-medium uppercase tracking-wider text-brand-accent">{cta.eyebrow}</p>
                <h2 className="mt-3 text-3xl font-semibold leading-tight sm:text-4xl">{cta.title}</h2>
                <p className="mx-auto mt-4 max-w-2xl text-base leading-relaxed text-primary-foreground/80">
                    {cta.description}
                </p>
                <div className="mt-8">
                    <Button asChild size="lg" className="bg-brand-ivory text-brand-blue hover:bg-brand-ivory/90">
                        <Link href="/sign-in">{cta.button}</Link>
                    </Button>
                </div>
            </div>
        </section>
    );
};
