import type { Metadata } from 'next';
import { Cormorant_Garamond } from 'next/font/google';
import { MarketingCta } from '@/components/marketing/MarketingCta';
import { MarketingFeatureSection } from '@/components/marketing/MarketingFeatureSection';
import { MarketingHeader } from '@/components/marketing/MarketingHeader';
import { MarketingHero } from '@/components/marketing/MarketingHero';
import { MarketingWorkflow } from '@/components/marketing/MarketingWorkflow';

const display = Cormorant_Garamond({
    subsets: ['latin'],
    weight: ['500', '600'],
    variable: '--font-display',
    display: 'swap'
});

export const metadata: Metadata = {
    title: 'Nova Builder | Contenuti social per piccole imprese',
    description:
        'Nova Builder aiuta le piccole imprese a trasformare dettagli, asset e obiettivi in contenuti social da rivedere e approvare.'
};

export default function MarketingPage() {
    return (
        <main className={`${display.variable} min-h-screen bg-background`}>
            <MarketingHeader />
            <MarketingHero />
            <MarketingWorkflow />
            <MarketingFeatureSection />
            <MarketingCta />
        </main>
    );
}
