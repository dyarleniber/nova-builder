'use client';

import { useTranslation } from '@/lib/i18n/useTranslation';

export const MarketingWorkflow = () => {
    const { t } = useTranslation();
    const workflow = t.marketing.workflow;

    return (
        <section id="how-it-works" className="bg-card px-4 py-24 sm:px-6 lg:px-8">
            <div className="mx-auto max-w-7xl">
                <div className="grid gap-12 lg:grid-cols-[0.8fr_1.2fr] lg:items-start">
                    <div>
                        <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                            {workflow.eyebrow}
                        </p>
                        <h2 className="mt-3 text-3xl font-semibold leading-tight text-foreground sm:text-4xl">
                            {workflow.title}
                        </h2>
                        <p className="mt-4 text-base leading-relaxed text-muted-foreground">{workflow.description}</p>
                    </div>

                    <div className="space-y-4">
                        {workflow.steps.map((step) => (
                            <article key={step.label} className="rounded-xl border border-border bg-background p-6">
                                <p className="text-xs font-medium uppercase tracking-wider text-brand-accent">
                                    {step.label}
                                </p>
                                <h3 className="mt-2 text-lg font-semibold">{step.title}</h3>
                                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{step.description}</p>
                            </article>
                        ))}
                    </div>
                </div>
            </div>
        </section>
    );
};
