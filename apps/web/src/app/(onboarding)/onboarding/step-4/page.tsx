'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useForm, Controller } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Label } from '@/components/ui/Label';
import { toast } from 'sonner';
import { BrandKitFromQuestionnaireSchema } from '@nova-builder/validators';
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

const schema = BrandKitFromQuestionnaireSchema.extend({
    competitors: z.string().optional()
});

export default function Step4Page() {
    const router = useRouter();
    const [saving, setSaving] = useState(false);

    const {
        register,
        handleSubmit,
        control,
        setError,
        formState: { errors }
    } = useForm({
        resolver: zodResolver(schema),
        defaultValues: { tone: [], competitors: '' }
    });

    const getToken = async () => {
        const tokenRes = await fetch(`${process.env.NEXT_PUBLIC_API_BASE_URL}/api/auth/token`, {
            credentials: 'include'
        });
        const { token } = (await tokenRes.json()) as { token: string };
        return token;
    };

    const onSubmit = async (values: z.infer<typeof schema>) => {
        setSaving(true);
        try {
            const token = await getToken();

            const competitorsList = values.competitors
                ? values.competitors
                      .split(',')
                      .map((c) => c.trim())
                      .filter(Boolean)
                : [];

            const brandKitRes = await fetch(`${process.env.NEXT_PUBLIC_API_BASE_URL}/brand-kit/from-questionnaire`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
                body: JSON.stringify({
                    businessName: values.businessName,
                    industry: values.industry || undefined,
                    description: values.description || undefined,
                    tone: values.tone,
                    writingStyle: values.writingStyle || undefined,
                    targetAudience: values.targetAudience || undefined,
                    audienceAge: values.audienceAge || undefined,
                    competitors: competitorsList.length > 0 ? competitorsList : undefined
                })
            });

            if (!brandKitRes.ok) {
                const handled = await handleValidationError(brandKitRes, setError);
                if (handled) return;
                throw new Error('Failed to save brand questionnaire');
            }

            await fetch(`${process.env.NEXT_PUBLIC_API_BASE_URL}/onboarding`, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
                body: JSON.stringify({
                    currentStep: 5,
                    completedSteps: [1, 2, 3, 4]
                })
            });

            toast.success('Brand questionnaire saved.');
            router.push('/onboarding/step-5');
        } catch {
            toast.error('Failed to save. Please try again.');
        } finally {
            setSaving(false);
        }
    };

    return (
        <div className="space-y-8">
            <div>
                <p className="text-sm text-muted-foreground">Step 4 of 8</p>
                <h1 className="mt-1 text-2xl font-semibold">Tell us about your brand</h1>
                <p className="mt-2 text-sm text-muted-foreground">
                    Answer a few questions so we can build your brand kit.
                </p>
            </div>

            <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
                <div className="space-y-2">
                    <Label htmlFor="businessName">Business Name *</Label>
                    <Input id="businessName" {...register('businessName')} placeholder="Your Company Inc." />
                    {errors.businessName && <p className="text-sm text-destructive">{errors.businessName.message}</p>}
                </div>

                <div className="space-y-2">
                    <Label htmlFor="industry">Industry</Label>
                    <Input id="industry" {...register('industry')} placeholder="e.g. E-commerce, SaaS, Retail" />
                </div>

                <div className="space-y-2">
                    <Label htmlFor="description">What does your business do?</Label>
                    <textarea
                        id="description"
                        {...register('description')}
                        rows={3}
                        placeholder="Describe your products or services..."
                        className="flex w-full rounded-md border border-input bg-background px-3 py-2 text-base shadow-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
                    />
                </div>

                <div className="space-y-3">
                    <Label>
                        Brand Tone * <span className="font-normal text-muted-foreground">(select all that apply)</span>
                    </Label>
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
                    <Label htmlFor="writingStyle">Writing Style</Label>
                    <Input
                        id="writingStyle"
                        {...register('writingStyle')}
                        placeholder="e.g. Conversational, Formal, Story-driven"
                    />
                </div>

                <div className="space-y-2">
                    <Label htmlFor="targetAudience">Target Audience</Label>
                    <Input
                        id="targetAudience"
                        {...register('targetAudience')}
                        placeholder="e.g. Small business owners aged 25-45"
                    />
                </div>

                <div className="space-y-2">
                    <Label htmlFor="audienceAge">Audience Age Range</Label>
                    <Input id="audienceAge" {...register('audienceAge')} placeholder="e.g. 25-45" />
                </div>

                <div className="space-y-2">
                    <Label htmlFor="competitors">Competitors</Label>
                    <Input
                        id="competitors"
                        {...register('competitors')}
                        placeholder="e.g. CompanyA, CompanyB (comma-separated)"
                    />
                </div>

                <div className="flex items-center justify-between pt-2">
                    <Button type="button" variant="ghost" onClick={() => router.push('/onboarding/step-3')}>
                        Back
                    </Button>
                    <Button type="submit" disabled={saving}>
                        {saving ? 'Saving...' : 'Continue'}
                    </Button>
                </div>
            </form>
        </div>
    );
}
