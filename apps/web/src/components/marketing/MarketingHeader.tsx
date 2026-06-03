'use client';

import Link from 'next/link';
import { Button } from '@/components/ui/Button';
import { languageLabels, supportedLanguages } from '@/lib/i18n/translations';
import { useTranslation } from '@/lib/i18n/useTranslation';

export const MarketingHeader = () => {
    const { language, setLanguage, t } = useTranslation();
    const nav = t.marketing.nav;

    return (
        <header className="sticky top-0 z-10 border-b border-border bg-background/95 backdrop-blur">
            <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
                <Link href="/" className="text-base font-medium text-primary">
                    nova builder
                </Link>

                <nav className="hidden items-center gap-6 sm:flex" aria-label="Marketing navigation">
                    <a href="#how-it-works" className="text-sm text-muted-foreground hover:text-foreground">
                        {nav.howItWorks}
                    </a>
                    <a href="#features" className="text-sm text-muted-foreground hover:text-foreground">
                        {nav.features}
                    </a>
                    <a href="#ready" className="text-sm text-muted-foreground hover:text-foreground">
                        {nav.getStarted}
                    </a>
                </nav>

                <div className="flex items-center gap-2">
                    <label htmlFor="language" className="sr-only">
                        {nav.languageLabel}
                    </label>
                    <select
                        id="language"
                        value={language}
                        onChange={(event) => {
                            setLanguage(event.target.value as typeof language);
                        }}
                        className="h-8 rounded-md border border-input bg-background px-2 text-sm text-foreground shadow-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                    >
                        {supportedLanguages.map((supportedLanguage) => (
                            <option key={supportedLanguage} value={supportedLanguage}>
                                {languageLabels[supportedLanguage]}
                            </option>
                        ))}
                    </select>
                    <Button asChild size="sm">
                        <Link href="/sign-in">{nav.signIn}</Link>
                    </Button>
                </div>
            </div>
        </header>
    );
};
