import { CheckCircle2 } from 'lucide-react';

const GETTING_STARTED_STEPS = [
    'Complete your brand profile in Brand kit — add your business name, colors, and tone.',
    'Upload your photos and assets so AI can use them in posts.',
    'Set your content strategy — choose goals, platforms, and posting frequency.',
    'Generate your first week of content from the Calendar page.',
    'Review and approve posts before they go live.'
];

const FAQ = [
    {
        question: 'How does the AI know what to write?',
        answer: 'Nova Builder learns from your brand kit — your tone, audience, products, and goals. The more you fill in, the better the posts will sound like you.'
    },
    {
        question: 'Can I edit a post before it goes live?',
        answer: 'Yes. Every post goes to the approval queue first. You can edit the caption, swap the image, or reject it entirely from the Approve page or the Calendar.'
    },
    {
        question: 'What if I miss an approval and the post goes live?',
        answer: 'Posts are only published if they have an approved status and a scheduled time set. They will not go out on their own — you are always in control.'
    },
    {
        question: 'How do I connect my social accounts?',
        answer: 'Platform connections are set up in your workspace settings. Go to Settings and look for the Social accounts section. You will need to authorise each platform once.'
    }
];

export default function HelpPage() {
    return (
        <div className="mx-auto max-w-2xl space-y-10">
            <div>
                <h1 className="text-2xl font-semibold">Help</h1>
                <p className="mt-1 text-sm text-muted-foreground">
                    Get started quickly and find answers to common questions.
                </p>
            </div>

            <section>
                <h2 className="text-lg font-semibold">Getting started</h2>
                <p className="mt-1 text-sm text-muted-foreground">
                    Complete these five steps to get the most out of Nova Builder.
                </p>
                <ol className="mt-4 space-y-3">
                    {GETTING_STARTED_STEPS.map((step, i) => (
                        <li key={i} className="flex items-start gap-3">
                            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-success" aria-hidden="true" />
                            <span className="text-sm">{step}</span>
                        </li>
                    ))}
                </ol>
            </section>

            <section>
                <h2 className="text-lg font-semibold">Frequently asked questions</h2>
                <dl className="mt-4 space-y-6">
                    {FAQ.map((item) => (
                        <div key={item.question}>
                            <dt className="text-sm font-medium">{item.question}</dt>
                            <dd className="mt-1 text-sm text-muted-foreground">{item.answer}</dd>
                        </div>
                    ))}
                </dl>
            </section>

            <section className="rounded-lg border border-border bg-card p-6 shadow-sm">
                <h2 className="text-lg font-semibold">Contact support</h2>
                <p className="mt-1 text-sm text-muted-foreground">
                    Can&apos;t find what you&apos;re looking for? We&apos;re happy to help.
                </p>
                <div className="mt-4 space-y-2 text-sm">
                    <p>
                        Email us at{' '}
                        <a href="mailto:support@novabuilder.app" className="text-primary hover:underline">
                            support@novabuilder.app
                        </a>
                    </p>
                    <p>
                        Browse the{' '}
                        <a
                            href="https://docs.novabuilder.app"
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-primary hover:underline"
                        >
                            documentation
                        </a>
                    </p>
                </div>
            </section>
        </div>
    );
}
