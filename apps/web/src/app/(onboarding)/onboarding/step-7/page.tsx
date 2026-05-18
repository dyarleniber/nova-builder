'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useForm, Controller } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { Button } from '@/components/ui/Button';
import { Label } from '@/components/ui/Label';
import { toast } from 'sonner';
import { StrategyFromQuestionnaireSchema } from '@nova-builder/validators';
import { handleValidationError } from '@/lib/api/handleValidationError';

const GOALS = [
    { value: 'awareness', label: 'Brand Awareness' },
    { value: 'engagement', label: 'Engagement' },
    { value: 'leads', label: 'Lead Generation' },
    { value: 'sales', label: 'Sales' },
    { value: 'retention', label: 'Customer Retention' }
] as const;

const CADENCES = [
    { value: 'daily', label: 'Daily' },
    { value: '3x_week', label: '3× per week' },
    { value: '2x_week', label: '2× per week' },
    { value: 'weekly', label: 'Weekly' }
] as const;

const PLATFORMS = [
    { value: 'instagram', label: 'Instagram' },
    { value: 'facebook', label: 'Facebook' },
    { value: 'linkedin', label: 'LinkedIn' },
    { value: 'twitter', label: 'Twitter/X' },
    { value: 'tiktok', label: 'TikTok' }
] as const;

const schema = StrategyFromQuestionnaireSchema.extend({
    cadence: z.enum(['daily', '3x_week', '2x_week', 'weekly'], {
        error: 'Select a posting cadence'
    })
});

export default function Step7Page() {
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
        defaultValues: {
            goals: [],
            platforms: [],
            targetAudience: ''
        }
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

            const strategyRes = await fetch(`${process.env.NEXT_PUBLIC_API_BASE_URL}/strategy/from-questionnaire`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
                body: JSON.stringify({
                    goals: values.goals,
                    cadence: values.cadence,
                    platforms: values.platforms,
                    targetAudience: values.targetAudience || undefined
                })
            });

            if (!strategyRes.ok) {
                const handled = await handleValidationError(strategyRes, setError);
                if (handled) return;
                throw new Error('Failed to save content strategy');
            }

            await fetch(`${process.env.NEXT_PUBLIC_API_BASE_URL}/onboarding`, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
                body: JSON.stringify({
                    currentStep: 8,
                    completedSteps: [1, 2, 3, 4, 5, 6, 7]
                })
            });

            toast.success('Content strategy saved.');
            router.push('/onboarding/step-8');
        } catch {
            toast.error('Failed to save. Please try again.');
        } finally {
            setSaving(false);
        }
    };

    return (
        <div className="space-y-8">
            <div>
                <p className="text-sm text-muted-foreground">Step 7 of 8</p>
                <h1 className="mt-1 text-2xl font-semibold">Content strategy</h1>
                <p className="mt-2 text-sm text-muted-foreground">
                    Tell us about your content goals and where you'll be posting.
                </p>
            </div>

            <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
                {/* Goals */}
                <div className="space-y-3">
                    <Label>
                        Goals * <span className="font-normal text-muted-foreground">(select all that apply)</span>
                    </Label>
                    <Controller
                        name="goals"
                        control={control}
                        render={({ field }) => (
                            <div className="flex flex-wrap gap-2">
                                {GOALS.map((goal) => {
                                    const selected = field.value.includes(goal.value);
                                    return (
                                        <button
                                            key={goal.value}
                                            type="button"
                                            onClick={() => {
                                                field.onChange(
                                                    selected
                                                        ? field.value.filter((v) => v !== goal.value)
                                                        : [...field.value, goal.value]
                                                );
                                            }}
                                            className={`rounded-full border px-4 py-1.5 text-sm transition-colors ${
                                                selected
                                                    ? 'border-primary bg-primary text-primary-foreground'
                                                    : 'border-border bg-background hover:border-primary hover:bg-accent'
                                            }`}
                                        >
                                            {goal.label}
                                        </button>
                                    );
                                })}
                            </div>
                        )}
                    />
                    {errors.goals && <p className="text-sm text-destructive">{errors.goals.message}</p>}
                </div>

                {/* Cadence */}
                <div className="space-y-3">
                    <Label>Posting cadence *</Label>
                    <Controller
                        name="cadence"
                        control={control}
                        render={({ field }) => (
                            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                                {CADENCES.map((cadence) => {
                                    const selected = field.value === cadence.value;
                                    return (
                                        <button
                                            key={cadence.value}
                                            type="button"
                                            onClick={() => field.onChange(cadence.value)}
                                            className={`rounded-lg border px-4 py-3 text-sm transition-colors ${
                                                selected
                                                    ? 'border-primary bg-primary text-primary-foreground'
                                                    : 'border-border bg-background hover:border-primary hover:bg-accent'
                                            }`}
                                        >
                                            {cadence.label}
                                        </button>
                                    );
                                })}
                            </div>
                        )}
                    />
                    {errors.cadence && <p className="text-sm text-destructive">{errors.cadence.message}</p>}
                </div>

                {/* Platforms */}
                <div className="space-y-3">
                    <Label>
                        Platforms * <span className="font-normal text-muted-foreground">(select all that apply)</span>
                    </Label>
                    <Controller
                        name="platforms"
                        control={control}
                        render={({ field }) => (
                            <div className="flex flex-wrap gap-2">
                                {PLATFORMS.map((platform) => {
                                    const selected = field.value.includes(platform.value);
                                    return (
                                        <button
                                            key={platform.value}
                                            type="button"
                                            onClick={() => {
                                                field.onChange(
                                                    selected
                                                        ? field.value.filter((v) => v !== platform.value)
                                                        : [...field.value, platform.value]
                                                );
                                            }}
                                            className={`rounded-full border px-4 py-1.5 text-sm transition-colors ${
                                                selected
                                                    ? 'border-primary bg-primary text-primary-foreground'
                                                    : 'border-border bg-background hover:border-primary hover:bg-accent'
                                            }`}
                                        >
                                            {platform.label}
                                        </button>
                                    );
                                })}
                            </div>
                        )}
                    />
                    {errors.platforms && <p className="text-sm text-destructive">{errors.platforms.message}</p>}
                </div>

                {/* Target Audience */}
                <div className="space-y-2">
                    <Label htmlFor="targetAudience">Target audience</Label>
                    <textarea
                        id="targetAudience"
                        {...register('targetAudience')}
                        rows={3}
                        placeholder="Describe who you're trying to reach..."
                        className="flex w-full rounded-md border border-input bg-background px-3 py-2 text-base shadow-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
                    />
                </div>

                <div className="flex items-center justify-between pt-2">
                    <Button type="button" variant="ghost" onClick={() => router.push('/onboarding/step-6')}>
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
