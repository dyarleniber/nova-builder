'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useForm, Controller } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Label } from '@/components/ui/Label';
import { toast } from 'sonner';
import { BrandKitFromQuestionnaireSchema } from '@nova-builder/validators';
import type { BrandKit } from '@nova-builder/types';
import { handleValidationError } from '@/lib/api/handleValidationError';

const TONE_OPTIONS = [
    'Professional',
    'Friendly',
    'Inspiring',
    'Bold',
    'Playful',
    'Minimal',
    'Luxurious',
    'Educational'
];

const schema = BrandKitFromQuestionnaireSchema.pick({
    businessName: true,
    industry: true,
    description: true,
    tone: true,
    targetAudience: true
}).extend({
    primaryColor: z.string().optional()
});

type FormValues = z.infer<typeof schema>;

export default function Step3Page() {
    const router = useRouter();
    const [brandKit, setBrandKit] = useState<BrandKit | null>(null);
    const [loadingBrandKit, setLoadingBrandKit] = useState(true);
    const [saving, setSaving] = useState(false);

    const {
        register,
        handleSubmit,
        reset,
        control,
        setError,
        formState: { errors }
    } = useForm<FormValues>({
        resolver: zodResolver(schema),
        defaultValues: { tone: [] }
    });

    const getToken = async () => {
        const tokenRes = await fetch(`${process.env.NEXT_PUBLIC_API_BASE_URL}/api/auth/token`, {
            credentials: 'include'
        });
        const { token } = (await tokenRes.json()) as { token: string };
        return token;
    };

    useEffect(() => {
        const fetchBrandKit = async () => {
            try {
                const token = await getToken();
                const res = await fetch(`${process.env.NEXT_PUBLIC_API_BASE_URL}/brand-kit`, {
                    headers: { Authorization: `Bearer ${token}` }
                });
                if (!res.ok) throw new Error('Failed to fetch brand kit');
                const data = (await res.json()) as BrandKit | null;
                setBrandKit(data);
                if (data) {
                    reset({
                        businessName: data.businessName ?? '',
                        industry: data.industry ?? '',
                        description: data.description ?? '',
                        primaryColor: data.primaryColor ?? '',
                        tone: data.tone ?? [],
                        targetAudience: data.targetAudience ?? ''
                    });
                }
            } catch {
                toast.error('Failed to load brand kit data.');
            } finally {
                setLoadingBrandKit(false);
            }
        };

        void fetchBrandKit();
    }, [reset]);

    const isAiSuggested = (field: string) => {
        if (!brandKit?.confidence) return false;
        return (brandKit.confidence[field] ?? 0) > 0.5;
    };

    const onSubmit = async (values: FormValues) => {
        setSaving(true);
        try {
            const token = await getToken();

            const brandKitRes = await fetch(`${process.env.NEXT_PUBLIC_API_BASE_URL}/brand-kit`, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
                body: JSON.stringify({
                    businessName: values.businessName,
                    industry: values.industry || null,
                    description: values.description || null,
                    primaryColor: values.primaryColor || null,
                    tone: values.tone,
                    targetAudience: values.targetAudience || null
                })
            });

            if (!brandKitRes.ok) {
                const handled = await handleValidationError(brandKitRes, setError);
                if (handled) return;
                throw new Error('Failed to save brand kit');
            }

            await fetch(`${process.env.NEXT_PUBLIC_API_BASE_URL}/onboarding`, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
                body: JSON.stringify({
                    currentStep: 4,
                    completedSteps: [1, 2, 3]
                })
            });

            toast.success('Brand profile saved.');
            router.push('/onboarding/step-4');
        } catch {
            toast.error('Failed to save. Please try again.');
        } finally {
            setSaving(false);
        }
    };

    if (loadingBrandKit) {
        return (
            <div className="space-y-8">
                <div>
                    <p className="text-sm text-muted-foreground">Step 3 of 8</p>
                    <h1 className="mt-1 text-2xl font-semibold">Review your brand profile</h1>
                </div>
                <div className="flex items-center justify-center py-12">
                    <div className="h-8 w-8 animate-spin rounded-full border-4 border-border border-t-primary" />
                </div>
            </div>
        );
    }

    return (
        <div className="space-y-8">
            <div>
                <p className="text-sm text-muted-foreground">Step 3 of 8</p>
                <h1 className="mt-1 text-2xl font-semibold">Review your brand profile</h1>
                <p className="mt-2 text-sm text-muted-foreground">
                    We've pre-filled what we found. Review and edit anything that looks off.
                </p>
            </div>

            <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
                <div className="space-y-2">
                    <div className="flex items-center gap-2">
                        <Label htmlFor="businessName">Business Name *</Label>
                        {isAiSuggested('businessName') && (
                            <span className="text-xs text-muted-foreground">(AI suggested)</span>
                        )}
                    </div>
                    <Input id="businessName" {...register('businessName')} />
                    {errors.businessName && <p className="text-sm text-destructive">{errors.businessName.message}</p>}
                </div>

                <div className="space-y-2">
                    <div className="flex items-center gap-2">
                        <Label htmlFor="industry">Industry</Label>
                        {isAiSuggested('industry') && (
                            <span className="text-xs text-muted-foreground">(AI suggested)</span>
                        )}
                    </div>
                    <Input id="industry" {...register('industry')} placeholder="e.g. E-commerce, SaaS, Retail" />
                </div>

                <div className="space-y-2">
                    <div className="flex items-center gap-2">
                        <Label htmlFor="description">Description</Label>
                        {isAiSuggested('description') && (
                            <span className="text-xs text-muted-foreground">(AI suggested)</span>
                        )}
                    </div>
                    <textarea
                        id="description"
                        {...register('description')}
                        rows={3}
                        placeholder="Describe what your business does..."
                        className="flex w-full rounded-md border border-input bg-background px-3 py-2 text-base shadow-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
                    />
                </div>

                <div className="space-y-2">
                    <div className="flex items-center gap-2">
                        <Label htmlFor="primaryColor">Primary Color</Label>
                        {isAiSuggested('primaryColor') && (
                            <span className="text-xs text-muted-foreground">(AI suggested)</span>
                        )}
                    </div>
                    <Input id="primaryColor" {...register('primaryColor')} placeholder="#3B82F6" />
                </div>

                <div className="space-y-3">
                    <div className="flex items-center gap-2">
                        <Label>
                            Brand Tone *{' '}
                            <span className="font-normal text-muted-foreground">(select all that apply)</span>
                        </Label>
                        {isAiSuggested('tone') && <span className="text-xs text-muted-foreground">(AI suggested)</span>}
                    </div>
                    <Controller
                        name="tone"
                        control={control}
                        render={({ field }) => (
                            <div className="flex flex-wrap gap-2">
                                {TONE_OPTIONS.map((option) => {
                                    const selected = field.value.includes(option);
                                    return (
                                        <button
                                            key={option}
                                            type="button"
                                            onClick={() => {
                                                field.onChange(
                                                    selected
                                                        ? field.value.filter((v) => v !== option)
                                                        : [...field.value, option]
                                                );
                                            }}
                                            className={`rounded-full border px-4 py-1.5 text-sm transition-colors ${
                                                selected
                                                    ? 'border-primary bg-primary text-primary-foreground'
                                                    : 'border-border bg-background hover:border-primary hover:bg-accent'
                                            }`}
                                        >
                                            {option}
                                        </button>
                                    );
                                })}
                            </div>
                        )}
                    />
                    {errors.tone && <p className="text-sm text-destructive">{errors.tone.message}</p>}
                </div>

                <div className="space-y-2">
                    <div className="flex items-center gap-2">
                        <Label htmlFor="targetAudience">Target Audience</Label>
                        {isAiSuggested('targetAudience') && (
                            <span className="text-xs text-muted-foreground">(AI suggested)</span>
                        )}
                    </div>
                    <Input
                        id="targetAudience"
                        {...register('targetAudience')}
                        placeholder="e.g. Small business owners aged 25-45"
                    />
                </div>

                <div className="flex items-center justify-between pt-2">
                    <Button type="button" variant="ghost" onClick={() => router.push('/onboarding/step-2')}>
                        Back
                    </Button>
                    <Button type="submit" disabled={saving}>
                        {saving ? 'Saving...' : 'Save & Continue'}
                    </Button>
                </div>
            </form>
        </div>
    );
}
