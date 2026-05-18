'use client';

import { useState } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import type { TemplateCategory } from '@nova-builder/types';
import { getTemplates } from '@/lib/api/templates';
import { postGenerateOnDemand } from '@/lib/api/generation';

const CATEGORIES: Array<{ label: string; value: TemplateCategory | '' }> = [
    { label: 'All', value: '' },
    { label: 'Announcement', value: 'announcement' },
    { label: 'Promotion', value: 'promotion' },
    { label: 'Behind the Scenes', value: 'behind-the-scenes' },
    { label: 'Customer Story', value: 'customer-story' },
    { label: 'Product Spotlight', value: 'product-spotlight' },
    { label: 'Educational', value: 'educational' },
    { label: 'Seasonal', value: 'seasonal' },
    { label: 'Holiday', value: 'holiday' },
    { label: 'Motivational', value: 'motivational' }
];

export default function TemplateGalleryPage() {
    const router = useRouter();
    const [categoryFilter, setCategoryFilter] = useState<TemplateCategory | ''>('');
    const [selectedId, setSelectedId] = useState<string | null>(null);

    const { data: templates = [], isLoading } = useQuery({
        queryKey: ['templates', categoryFilter],
        queryFn: () => getTemplates(categoryFilter || undefined)
    });

    const generateMutation = useMutation({
        mutationFn: (templateId: string) => postGenerateOnDemand({ type: 'template', templateId, variantCount: 3 }),
        onSuccess: (variants) => {
            const postId = variants[0]?.id;
            if (postId) {
                router.push(`/compose?step=pick&postIds=${variants.map((v) => v.id).join(',')}`);
            }
        },
        onError: () => toast.error("Couldn't generate from template. Try again?")
    });

    const handleSelect = (templateId: string) => {
        setSelectedId(templateId);
        generateMutation.mutate(templateId);
    };

    if (isLoading) {
        return (
            <div className="space-y-6">
                <TemplateGalleryHeader />
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {Array.from({ length: 6 }).map((_, i) => (
                        <div key={i} className="h-36 animate-pulse rounded-lg bg-muted" />
                    ))}
                </div>
            </div>
        );
    }

    return (
        <div className="space-y-6">
            <TemplateGalleryHeader />

            <div className="flex flex-wrap gap-2">
                {CATEGORIES.map(({ label, value }) => (
                    <button
                        key={value}
                        type="button"
                        onClick={() => setCategoryFilter(value)}
                        className={`rounded-full px-3 py-1.5 text-xs font-medium transition-colors ${
                            categoryFilter === value
                                ? 'bg-primary text-primary-foreground'
                                : 'bg-secondary text-secondary-foreground hover:bg-accent'
                        }`}
                    >
                        {label}
                    </button>
                ))}
            </div>

            {templates.length === 0 ? (
                <p className="text-sm text-muted-foreground">No templates found.</p>
            ) : (
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {templates.map((tpl) => (
                        <button
                            key={tpl.id}
                            type="button"
                            onClick={() => handleSelect(tpl.id)}
                            disabled={generateMutation.isPending}
                            className={`flex flex-col gap-2 rounded-lg border p-4 text-left transition-colors hover:border-primary hover:bg-accent focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 ${
                                selectedId === tpl.id ? 'border-primary bg-accent' : 'border-border bg-card'
                            }`}
                        >
                            <span className="text-sm font-semibold">{tpl.name}</span>
                            <span className="text-xs text-muted-foreground">{tpl.description}</span>
                            {selectedId === tpl.id && generateMutation.isPending && (
                                <span className="text-xs text-primary">Generating…</span>
                            )}
                        </button>
                    ))}
                </div>
            )}
        </div>
    );
}

const TemplateGalleryHeader = () => (
    <div>
        <h1 className="text-2xl font-semibold">Template gallery</h1>
        <p className="mt-1 text-sm text-muted-foreground">
            Pick a template to generate a post instantly with your brand voice.
        </p>
    </div>
);
