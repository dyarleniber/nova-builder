'use client';

import { useState, useEffect } from 'react';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation } from '@tanstack/react-query';
import { MessageSquare, X } from 'lucide-react';
import { SubmitFeedbackSchema, type SubmitFeedbackInput } from '@nova-builder/validators';
import { submitFeedback } from '@/lib/api/feedback';
import { Button } from '@/components/ui/Button';
import { Label } from '@/components/ui/Label';

export const FeedbackWidget = () => {
    const [open, setOpen] = useState(false);
    const [submitted, setSubmitted] = useState(false);

    const {
        register,
        handleSubmit,
        control,
        reset,
        formState: { errors }
    } = useForm<SubmitFeedbackInput>({
        resolver: zodResolver(SubmitFeedbackSchema),
        defaultValues: { rating: 0, text: '', route: '' }
    });

    const mutation = useMutation({
        mutationFn: submitFeedback,
        onSuccess: () => {
            setSubmitted(true);
            reset();
        }
    });

    useEffect(() => {
        if (!submitted) return;
        const timer = setTimeout(() => {
            setSubmitted(false);
            setOpen(false);
        }, 2000);
        return () => clearTimeout(timer);
    }, [submitted]);

    const handleOpen = () => {
        if (!open) {
            reset({ rating: 0, text: '', route: window.location.pathname });
        }
        setOpen((v) => !v);
    };

    return (
        <div className="fixed bottom-6 right-6 z-40 flex flex-col items-end gap-2">
            {open && (
                <div className="w-72 rounded-lg border border-border bg-card shadow-md">
                    <div className="flex items-center justify-between border-b border-border px-4 py-3">
                        <p className="text-sm font-semibold">Share your feedback</p>
                        <Button
                            variant="ghost"
                            size="icon"
                            aria-label="Close feedback"
                            className="h-6 w-6"
                            onClick={() => setOpen(false)}
                        >
                            <X className="h-4 w-4" />
                        </Button>
                    </div>

                    {submitted ? (
                        <div className="px-4 py-6 text-center">
                            <p className="text-sm font-medium">Thanks for your feedback.</p>
                        </div>
                    ) : (
                        <form onSubmit={handleSubmit((data) => mutation.mutate(data))} className="space-y-4 px-4 py-4">
                            <div className="space-y-1">
                                <Label>How are we doing?</Label>
                                <Controller
                                    name="rating"
                                    control={control}
                                    render={({ field }) => (
                                        <div className="flex gap-1" role="radiogroup" aria-label="Rating">
                                            {[1, 2, 3, 4, 5].map((star) => (
                                                <button
                                                    key={star}
                                                    type="button"
                                                    role="radio"
                                                    aria-checked={field.value === star}
                                                    aria-label={`${star} out of 5`}
                                                    onClick={() => field.onChange(star)}
                                                    className={`flex h-9 w-9 items-center justify-center rounded-md border text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring ${
                                                        field.value >= star
                                                            ? 'border-primary bg-primary text-primary-foreground'
                                                            : 'border-input bg-background hover:bg-accent'
                                                    }`}
                                                >
                                                    {star}
                                                </button>
                                            ))}
                                        </div>
                                    )}
                                />
                                {errors.rating && <p className="text-sm text-destructive">{errors.rating.message}</p>}
                            </div>

                            <div className="space-y-1">
                                <Label htmlFor="feedback-text">Tell us more (optional)</Label>
                                <textarea
                                    id="feedback-text"
                                    rows={3}
                                    placeholder="What could be better?"
                                    {...register('text')}
                                    className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-ring"
                                />
                            </div>

                            <input type="hidden" {...register('route')} />

                            <Button type="submit" size="sm" className="w-full" disabled={mutation.isPending}>
                                {mutation.isPending ? 'Sending…' : 'Submit'}
                            </Button>
                        </form>
                    )}
                </div>
            )}

            <Button variant="secondary" size="sm" onClick={handleOpen} aria-label="Open feedback" aria-expanded={open}>
                <MessageSquare className="mr-2 h-4 w-4" />
                Feedback
            </Button>
        </div>
    );
};
