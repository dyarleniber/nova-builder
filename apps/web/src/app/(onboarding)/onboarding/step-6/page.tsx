'use client';

import { useState, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Label } from '@/components/ui/Label';
import { toast } from 'sonner';

export default function Step6Page() {
    const router = useRouter();
    const [alwaysUse, setAlwaysUse] = useState<string[]>([]);
    const [avoid, setAvoid] = useState<string[]>([]);
    const [extraInstructions, setExtraInstructions] = useState('');
    const [alwaysUseInput, setAlwaysUseInput] = useState('');
    const [avoidInput, setAvoidInput] = useState('');
    const [saving, setSaving] = useState(false);
    const alwaysUseRef = useRef<HTMLInputElement>(null);
    const avoidRef = useRef<HTMLInputElement>(null);

    const getToken = async () => {
        const tokenRes = await fetch(`${process.env.NEXT_PUBLIC_API_BASE_URL}/api/auth/token`, {
            credentials: 'include'
        });
        const { token } = (await tokenRes.json()) as { token: string };
        return token;
    };

    const addTag = (value: string, list: string[], setList: (v: string[]) => void, setInput: (v: string) => void) => {
        const trimmed = value.trim();
        if (trimmed && !list.includes(trimmed)) {
            setList([...list, trimmed]);
        }
        setInput('');
    };

    const removeTag = (tag: string, list: string[], setList: (v: string[]) => void) => {
        setList(list.filter((t) => t !== tag));
    };

    const handleKeyDown = (
        e: React.KeyboardEvent<HTMLInputElement>,
        value: string,
        list: string[],
        setList: (v: string[]) => void,
        setInput: (v: string) => void
    ) => {
        if (e.key === 'Enter') {
            e.preventDefault();
            addTag(value, list, setList, setInput);
        }
    };

    const handleSave = async () => {
        setSaving(true);
        try {
            const token = await getToken();

            await fetch(`${process.env.NEXT_PUBLIC_API_BASE_URL}/brand-kit/guidelines`, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
                body: JSON.stringify({
                    alwaysUse,
                    avoid,
                    extraInstructions: extraInstructions || undefined
                })
            });

            await fetch(`${process.env.NEXT_PUBLIC_API_BASE_URL}/onboarding`, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
                body: JSON.stringify({
                    currentStep: 7,
                    completedSteps: [1, 2, 3, 4, 5, 6]
                })
            });

            toast.success('Guidelines saved.');
            router.push('/onboarding/step-7');
        } catch {
            toast.error('Failed to save. Please try again.');
        } finally {
            setSaving(false);
        }
    };

    return (
        <div className="space-y-8">
            <div>
                <p className="text-sm text-muted-foreground">Step 6 of 8</p>
                <h1 className="mt-1 text-2xl font-semibold">Brand guidelines</h1>
                <p className="mt-2 text-sm text-muted-foreground">
                    Define what your brand should always say, avoid, and any extra instructions for the AI.
                </p>
            </div>

            <div className="space-y-6">
                {/* Always use */}
                <div className="space-y-3">
                    <Label>Always use</Label>
                    <p className="text-sm text-muted-foreground">
                        Words, phrases, or style rules to always include in your content.
                    </p>
                    <div className="flex gap-2">
                        <Input
                            ref={alwaysUseRef}
                            value={alwaysUseInput}
                            onChange={(e) => setAlwaysUseInput(e.target.value)}
                            onKeyDown={(e) =>
                                handleKeyDown(e, alwaysUseInput, alwaysUse, setAlwaysUse, setAlwaysUseInput)
                            }
                            placeholder="Type and press Enter"
                        />
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() => addTag(alwaysUseInput, alwaysUse, setAlwaysUse, setAlwaysUseInput)}
                        >
                            Add
                        </Button>
                    </div>
                    {alwaysUse.length > 0 && (
                        <div className="flex flex-wrap gap-2">
                            {alwaysUse.map((tag) => (
                                <span
                                    key={tag}
                                    className="flex items-center gap-1 rounded-full bg-secondary px-3 py-1 text-sm text-secondary-foreground"
                                >
                                    {tag}
                                    <button
                                        type="button"
                                        onClick={() => removeTag(tag, alwaysUse, setAlwaysUse)}
                                        className="ml-1 text-muted-foreground hover:text-foreground"
                                        aria-label={`Remove ${tag}`}
                                    >
                                        ×
                                    </button>
                                </span>
                            ))}
                        </div>
                    )}
                </div>

                {/* Avoid */}
                <div className="space-y-3">
                    <Label>Avoid</Label>
                    <p className="text-sm text-muted-foreground">
                        Words, phrases, or topics to never use in your content.
                    </p>
                    <div className="flex gap-2">
                        <Input
                            ref={avoidRef}
                            value={avoidInput}
                            onChange={(e) => setAvoidInput(e.target.value)}
                            onKeyDown={(e) => handleKeyDown(e, avoidInput, avoid, setAvoid, setAvoidInput)}
                            placeholder="Type and press Enter"
                        />
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() => addTag(avoidInput, avoid, setAvoid, setAvoidInput)}
                        >
                            Add
                        </Button>
                    </div>
                    {avoid.length > 0 && (
                        <div className="flex flex-wrap gap-2">
                            {avoid.map((tag) => (
                                <span
                                    key={tag}
                                    className="flex items-center gap-1 rounded-full bg-destructive/10 px-3 py-1 text-sm text-destructive"
                                >
                                    {tag}
                                    <button
                                        type="button"
                                        onClick={() => removeTag(tag, avoid, setAvoid)}
                                        className="ml-1 hover:opacity-70"
                                        aria-label={`Remove ${tag}`}
                                    >
                                        ×
                                    </button>
                                </span>
                            ))}
                        </div>
                    )}
                </div>

                {/* Extra instructions */}
                <div className="space-y-2">
                    <Label htmlFor="extraInstructions">Extra instructions</Label>
                    <p className="text-sm text-muted-foreground">
                        Any additional context or rules for the AI when generating your content.
                    </p>
                    <textarea
                        id="extraInstructions"
                        value={extraInstructions}
                        onChange={(e) => setExtraInstructions(e.target.value)}
                        rows={4}
                        placeholder="e.g. Always end posts with a question to encourage engagement..."
                        className="flex w-full rounded-md border border-input bg-background px-3 py-2 text-base shadow-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
                    />
                </div>
            </div>

            <div className="flex items-center justify-between">
                <Button variant="ghost" onClick={() => router.push('/onboarding/step-5')}>
                    Back
                </Button>
                <Button onClick={handleSave} disabled={saving}>
                    {saving ? 'Saving...' : 'Save & Continue'}
                </Button>
            </div>
        </div>
    );
}
