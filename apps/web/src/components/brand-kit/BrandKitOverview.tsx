'use client';

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import type { BrandKit } from '@nova-builder/types';
import { PatchBrandKitSchema, PatchBrandKitGuidelinesSchema } from '@nova-builder/validators';
import type { PatchBrandKitInput, PatchBrandKitGuidelinesInput } from '@nova-builder/validators';
import { patchBrandKit, patchBrandKitGuidelines } from '@/lib/api/brandKit';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Label } from '@/components/ui/Label';

interface Props {
    initialBrandKit: BrandKit | null;
}

type CardKey = 'basics' | 'visual' | 'tone' | 'audience' | 'guidelines' | 'competitors';

const Card = ({
    title,
    children,
    editing,
    onEdit,
    onSave,
    onCancel,
    saving
}: {
    title: string;
    children: React.ReactNode;
    editing: boolean;
    onEdit: () => void;
    onSave: () => void;
    onCancel: () => void;
    saving: boolean;
}) => (
    <div className="rounded-lg border border-border bg-card p-5">
        <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-foreground">{title}</h2>
            {!editing ? (
                <Button variant="ghost" size="sm" onClick={onEdit}>
                    Edit
                </Button>
            ) : (
                <div className="flex gap-2">
                    <Button variant="ghost" size="sm" onClick={onCancel}>
                        Cancel
                    </Button>
                    <Button size="sm" onClick={onSave} disabled={saving}>
                        {saving ? 'Saving…' : 'Save'}
                    </Button>
                </div>
            )}
        </div>
        <div className="mt-4">{children}</div>
    </div>
);

const Field = ({ label, value }: { label: string; value: string | null | undefined }) => (
    <div>
        <p className="text-xs text-muted-foreground">{label}</p>
        <p className="mt-0.5 text-sm">{value ?? <span className="italic text-muted-foreground">Not set</span>}</p>
    </div>
);

export const BrandKitOverview = ({ initialBrandKit }: Props) => {
    const [brandKit, setBrandKit] = useState<BrandKit | null>(initialBrandKit);
    const [editingCard, setEditingCard] = useState<CardKey | null>(null);
    const [saving, setSaving] = useState(false);

    const basicsForm = useForm<PatchBrandKitInput>({
        resolver: zodResolver(PatchBrandKitSchema),
        values: {
            businessName: brandKit?.businessName ?? null,
            industry: brandKit?.industry ?? null,
            description: brandKit?.description ?? null
        }
    });

    const visualForm = useForm<PatchBrandKitInput>({
        resolver: zodResolver(PatchBrandKitSchema),
        values: {
            primaryColor: brandKit?.primaryColor ?? null,
            secondaryColor: brandKit?.secondaryColor ?? null,
            accentColor: brandKit?.accentColor ?? null,
            fontFamily: brandKit?.fontFamily ?? null,
            visualStyle: brandKit?.visualStyle ?? null
        }
    });

    const toneForm = useForm<PatchBrandKitInput>({
        resolver: zodResolver(PatchBrandKitSchema),
        values: {
            tone: brandKit?.tone ?? [],
            writingStyle: brandKit?.writingStyle ?? null
        }
    });

    const audienceForm = useForm<PatchBrandKitInput>({
        resolver: zodResolver(PatchBrandKitSchema),
        values: {
            targetAudience: brandKit?.targetAudience ?? null,
            audienceAge: brandKit?.audienceAge ?? null,
            audienceLocation: brandKit?.audienceLocation ?? null
        }
    });

    const guidelinesForm = useForm<PatchBrandKitGuidelinesInput>({
        resolver: zodResolver(PatchBrandKitGuidelinesSchema),
        values: {
            alwaysUse: brandKit?.guidelines?.alwaysUse ?? [],
            avoid: brandKit?.guidelines?.avoid ?? [],
            extraInstructions: brandKit?.guidelines?.extraInstructions ?? ''
        }
    });

    const competitorsForm = useForm<PatchBrandKitInput>({
        resolver: zodResolver(PatchBrandKitSchema),
        values: {
            competitors: brandKit?.competitors ?? []
        }
    });

    const save = async (card: CardKey) => {
        setSaving(true);
        try {
            let updated: BrandKit;
            if (card === 'guidelines') {
                updated = await patchBrandKitGuidelines(guidelinesForm.getValues());
            } else {
                const formMap: Record<Exclude<CardKey, 'guidelines'>, typeof basicsForm> = {
                    basics: basicsForm,
                    visual: visualForm,
                    tone: toneForm,
                    audience: audienceForm,
                    competitors: competitorsForm
                };
                updated = await patchBrandKit(formMap[card].getValues());
            }
            setBrandKit(updated);
            setEditingCard(null);
            toast.success('Brand kit updated.');
        } catch {
            toast.error('Failed to save. Please try again.');
        } finally {
            setSaving(false);
        }
    };

    const cancel = () => {
        setEditingCard(null);
        basicsForm.reset();
        visualForm.reset();
        toneForm.reset();
        audienceForm.reset();
        guidelinesForm.reset();
        competitorsForm.reset();
    };

    const cardProps = (key: CardKey) => ({
        editing: editingCard === key,
        onEdit: () => setEditingCard(key),
        onSave: () => void save(key),
        onCancel: cancel,
        saving
    });

    return (
        <div className="grid gap-4 md:grid-cols-2">
            <Card title="Business basics" {...cardProps('basics')}>
                {editingCard === 'basics' ? (
                    <div className="space-y-3">
                        <div className="space-y-1">
                            <Label htmlFor="businessName">Business name</Label>
                            <Input id="businessName" {...basicsForm.register('businessName')} />
                        </div>
                        <div className="space-y-1">
                            <Label htmlFor="industry">Industry</Label>
                            <Input id="industry" placeholder="e.g. Retail, SaaS" {...basicsForm.register('industry')} />
                        </div>
                        <div className="space-y-1">
                            <Label htmlFor="description">Description</Label>
                            <textarea
                                id="description"
                                rows={3}
                                className="flex w-full rounded-md border border-input bg-background px-3 py-2 text-sm shadow-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                                {...basicsForm.register('description')}
                            />
                        </div>
                    </div>
                ) : (
                    <div className="space-y-3">
                        <Field label="Business name" value={brandKit?.businessName} />
                        <Field label="Industry" value={brandKit?.industry} />
                        <Field label="Description" value={brandKit?.description} />
                    </div>
                )}
            </Card>

            <Card title="Visual identity" {...cardProps('visual')}>
                {editingCard === 'visual' ? (
                    <div className="space-y-3">
                        <div className="space-y-1">
                            <Label htmlFor="primaryColor">Primary colour</Label>
                            <Input id="primaryColor" placeholder="#3B82F6" {...visualForm.register('primaryColor')} />
                        </div>
                        <div className="space-y-1">
                            <Label htmlFor="secondaryColor">Secondary colour</Label>
                            <Input
                                id="secondaryColor"
                                placeholder="#6366F1"
                                {...visualForm.register('secondaryColor')}
                            />
                        </div>
                        <div className="space-y-1">
                            <Label htmlFor="fontFamily">Font family</Label>
                            <Input id="fontFamily" placeholder="e.g. Inter" {...visualForm.register('fontFamily')} />
                        </div>
                        <div className="space-y-1">
                            <Label htmlFor="visualStyle">Visual style</Label>
                            <Input
                                id="visualStyle"
                                placeholder="e.g. Minimalist, Bold"
                                {...visualForm.register('visualStyle')}
                            />
                        </div>
                    </div>
                ) : (
                    <div className="space-y-3">
                        <Field label="Primary colour" value={brandKit?.primaryColor} />
                        <Field label="Secondary colour" value={brandKit?.secondaryColor} />
                        <Field label="Font family" value={brandKit?.fontFamily} />
                        <Field label="Visual style" value={brandKit?.visualStyle} />
                    </div>
                )}
            </Card>

            <Card title="Tone & writing style" {...cardProps('tone')}>
                {editingCard === 'tone' ? (
                    <div className="space-y-3">
                        <div className="space-y-1">
                            <Label htmlFor="tone">Brand tone (comma-separated)</Label>
                            <Input
                                id="tone"
                                placeholder="e.g. Friendly, Professional"
                                defaultValue={brandKit?.tone?.join(', ') ?? ''}
                                onChange={(e) => {
                                    const val = e.target.value
                                        .split(',')
                                        .map((t) => t.trim())
                                        .filter(Boolean);
                                    toneForm.setValue('tone', val);
                                }}
                            />
                        </div>
                        <div className="space-y-1">
                            <Label htmlFor="writingStyle">Writing style</Label>
                            <Input
                                id="writingStyle"
                                placeholder="e.g. Conversational"
                                {...toneForm.register('writingStyle')}
                            />
                        </div>
                    </div>
                ) : (
                    <div className="space-y-3">
                        <Field label="Brand tone" value={brandKit?.tone?.join(', ') || null} />
                        <Field label="Writing style" value={brandKit?.writingStyle} />
                    </div>
                )}
            </Card>

            <Card title="Audience" {...cardProps('audience')}>
                {editingCard === 'audience' ? (
                    <div className="space-y-3">
                        <div className="space-y-1">
                            <Label htmlFor="targetAudience">Target audience</Label>
                            <Input
                                id="targetAudience"
                                placeholder="e.g. Small business owners aged 25–45"
                                {...audienceForm.register('targetAudience')}
                            />
                        </div>
                        <div className="space-y-1">
                            <Label htmlFor="audienceAge">Age range</Label>
                            <Input
                                id="audienceAge"
                                placeholder="e.g. 25–45"
                                {...audienceForm.register('audienceAge')}
                            />
                        </div>
                        <div className="space-y-1">
                            <Label htmlFor="audienceLocation">Location</Label>
                            <Input
                                id="audienceLocation"
                                placeholder="e.g. United States"
                                {...audienceForm.register('audienceLocation')}
                            />
                        </div>
                    </div>
                ) : (
                    <div className="space-y-3">
                        <Field label="Target audience" value={brandKit?.targetAudience} />
                        <Field label="Age range" value={brandKit?.audienceAge} />
                        <Field label="Location" value={brandKit?.audienceLocation} />
                    </div>
                )}
            </Card>

            <Card title="Guidelines" {...cardProps('guidelines')}>
                {editingCard === 'guidelines' ? (
                    <div className="space-y-3">
                        <div className="space-y-1">
                            <Label htmlFor="alwaysUse">Always use (comma-separated)</Label>
                            <Input
                                id="alwaysUse"
                                placeholder="e.g. Emojis, First-person voice"
                                defaultValue={brandKit?.guidelines?.alwaysUse?.join(', ') ?? ''}
                                onChange={(e) => {
                                    guidelinesForm.setValue(
                                        'alwaysUse',
                                        e.target.value
                                            .split(',')
                                            .map((t) => t.trim())
                                            .filter(Boolean)
                                    );
                                }}
                            />
                        </div>
                        <div className="space-y-1">
                            <Label htmlFor="avoid">Avoid (comma-separated)</Label>
                            <Input
                                id="avoid"
                                placeholder="e.g. Jargon, All-caps"
                                defaultValue={brandKit?.guidelines?.avoid?.join(', ') ?? ''}
                                onChange={(e) => {
                                    guidelinesForm.setValue(
                                        'avoid',
                                        e.target.value
                                            .split(',')
                                            .map((t) => t.trim())
                                            .filter(Boolean)
                                    );
                                }}
                            />
                        </div>
                        <div className="space-y-1">
                            <Label htmlFor="extraInstructions">Extra instructions</Label>
                            <textarea
                                id="extraInstructions"
                                rows={3}
                                className="flex w-full rounded-md border border-input bg-background px-3 py-2 text-sm shadow-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                                {...guidelinesForm.register('extraInstructions')}
                            />
                        </div>
                    </div>
                ) : (
                    <div className="space-y-3">
                        <Field label="Always use" value={brandKit?.guidelines?.alwaysUse?.join(', ') || null} />
                        <Field label="Avoid" value={brandKit?.guidelines?.avoid?.join(', ') || null} />
                        <Field label="Extra instructions" value={brandKit?.guidelines?.extraInstructions || null} />
                    </div>
                )}
            </Card>

            <Card title="Competitors" {...cardProps('competitors')}>
                {editingCard === 'competitors' ? (
                    <div className="space-y-1">
                        <Label htmlFor="competitors">Competitors (comma-separated)</Label>
                        <Input
                            id="competitors"
                            placeholder="e.g. Acme Corp, Globex"
                            defaultValue={brandKit?.competitors?.join(', ') ?? ''}
                            onChange={(e) => {
                                competitorsForm.setValue(
                                    'competitors',
                                    e.target.value
                                        .split(',')
                                        .map((t) => t.trim())
                                        .filter(Boolean)
                                );
                            }}
                        />
                    </div>
                ) : (
                    <Field label="Competitors" value={brandKit?.competitors?.join(', ') || null} />
                )}
            </Card>
        </div>
    );
};
