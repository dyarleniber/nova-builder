import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import { Toaster } from 'sonner';
import { QueryProvider } from '@/components/providers/QueryProvider';
import { I18nProvider } from '@/lib/i18n/I18nProvider';
import './globals.css';

const inter = Inter({
    subsets: ['latin'],
    variable: '--font-sans',
    display: 'swap'
});

export const metadata: Metadata = {
    title: 'Nova Builder',
    description: 'AI-powered social media content for small businesses'
};

interface Props {
    children: React.ReactNode;
}

export default function RootLayout({ children }: Props) {
    return (
        <html lang="it" className={inter.variable}>
            <body>
                <I18nProvider>
                    <QueryProvider>
                        {children}
                        <Toaster richColors position="top-right" />
                    </QueryProvider>
                </I18nProvider>
            </body>
        </html>
    );
}
