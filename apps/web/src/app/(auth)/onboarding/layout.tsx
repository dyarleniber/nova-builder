import type { ReactNode } from 'react';

interface Props {
    children: ReactNode;
}

export default function OnboardingLayout({ children }: Props) {
    return (
        <div className="min-h-screen bg-background">
            <div className="mx-auto max-w-2xl px-4 py-12">{children}</div>
        </div>
    );
}
