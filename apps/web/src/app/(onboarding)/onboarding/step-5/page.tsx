'use client';

import { useState, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/Button';
import { toast } from 'sonner';

type AssetCategory = 'logo' | 'product' | 'lifestyle';

interface UploadedFile {
    name: string;
    previewUrl: string;
    assetId: string;
}

interface ZoneState {
    files: UploadedFile[];
    uploading: boolean;
}

const ZONES: { key: AssetCategory; label: string; description: string }[] = [
    {
        key: 'logo',
        label: 'Logo',
        description: 'Upload your brand logo. PNG or SVG with transparency preferred.'
    },
    {
        key: 'product',
        label: 'Product Photos',
        description: 'Upload photos of your products or services.'
    },
    {
        key: 'lifestyle',
        label: 'Lifestyle / Team Photos',
        description: 'Upload lifestyle or team photos that represent your brand.'
    }
];

export default function Step5Page() {
    const router = useRouter();
    const [zones, setZones] = useState<Record<AssetCategory, ZoneState>>({
        logo: { files: [], uploading: false },
        product: { files: [], uploading: false },
        lifestyle: { files: [], uploading: false }
    });
    const [continuing, setContinuing] = useState(false);
    const inputRefs = useRef<Record<AssetCategory, HTMLInputElement | null>>({
        logo: null,
        product: null,
        lifestyle: null
    });

    const getToken = async () => {
        const tokenRes = await fetch(`${process.env.NEXT_PUBLIC_API_BASE_URL}/api/auth/token`, {
            credentials: 'include'
        });
        const { token } = (await tokenRes.json()) as { token: string };
        return token;
    };

    const uploadFile = async (file: File, category: AssetCategory) => {
        setZones((prev) => ({
            ...prev,
            [category]: { ...prev[category], uploading: true }
        }));

        try {
            const token = await getToken();

            const urlRes = await fetch(`${process.env.NEXT_PUBLIC_API_BASE_URL}/assets/upload-url`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
                body: JSON.stringify({
                    filename: file.name,
                    mimeType: file.type,
                    sizeBytes: file.size,
                    category
                })
            });

            if (!urlRes.ok) throw new Error('Failed to get upload URL');

            const { assetId, uploadUrl } = (await urlRes.json()) as {
                assetId: string;
                uploadUrl: string;
                r2Key: string;
            };

            const putRes = await fetch(uploadUrl, {
                method: 'PUT',
                headers: { 'Content-Type': file.type },
                body: file
            });

            if (!putRes.ok) throw new Error('Failed to upload file');

            const confirmRes = await fetch(`${process.env.NEXT_PUBLIC_API_BASE_URL}/assets/${assetId}/confirm`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
                body: JSON.stringify({ tags: [] })
            });

            if (!confirmRes.ok) throw new Error('Failed to confirm upload');

            const previewUrl = URL.createObjectURL(file);

            setZones((prev) => ({
                ...prev,
                [category]: {
                    uploading: false,
                    files: [...prev[category].files, { name: file.name, previewUrl, assetId }]
                }
            }));

            toast.success(`${file.name} uploaded successfully.`);
        } catch {
            setZones((prev) => ({
                ...prev,
                [category]: { ...prev[category], uploading: false }
            }));
            toast.error(`Failed to upload ${file.name}. Please try again.`);
        }
    };

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>, category: AssetCategory) => {
        const files = Array.from(e.target.files ?? []);
        if (files.length === 0) return;
        void Promise.all(files.map((file) => uploadFile(file, category)));
        e.target.value = '';
    };

    const handleDrop = (e: React.DragEvent<HTMLDivElement>, category: AssetCategory) => {
        e.preventDefault();
        const files = Array.from(e.dataTransfer.files).filter((f) => f.type.startsWith('image/'));
        if (files.length === 0) return;
        void Promise.all(files.map((file) => uploadFile(file, category)));
    };

    const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
        e.preventDefault();
    };

    const handleContinue = async () => {
        setContinuing(true);
        try {
            const token = await getToken();
            await fetch(`${process.env.NEXT_PUBLIC_API_BASE_URL}/onboarding`, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
                body: JSON.stringify({
                    currentStep: 6,
                    completedSteps: [1, 2, 3, 4, 5]
                })
            });
            router.push('/onboarding/step-6');
        } catch {
            toast.error('Something went wrong. Please try again.');
        } finally {
            setContinuing(false);
        }
    };

    return (
        <div className="space-y-8">
            <div>
                <p className="text-sm text-muted-foreground">Step 5 of 8</p>
                <h1 className="mt-1 text-2xl font-semibold">Upload brand assets</h1>
                <p className="mt-2 text-sm text-muted-foreground">
                    Add your logo, product photos, and lifestyle images. You can skip this and add them later.
                </p>
            </div>

            <div className="space-y-6">
                {ZONES.map((zone) => {
                    const state = zones[zone.key];
                    return (
                        <div key={zone.key} className="space-y-3">
                            <div className="flex items-center justify-between">
                                <div>
                                    <p className="font-medium">{zone.label}</p>
                                    <p className="text-sm text-muted-foreground">{zone.description}</p>
                                </div>
                                {state.files.length > 0 && (
                                    <span className="text-sm text-muted-foreground">{state.files.length} uploaded</span>
                                )}
                            </div>

                            <div
                                className="relative flex min-h-[120px] cursor-pointer flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed border-border bg-card p-6 text-center transition-colors hover:border-primary hover:bg-accent"
                                onDrop={(e) => handleDrop(e, zone.key)}
                                onDragOver={handleDragOver}
                                onClick={() => inputRefs.current[zone.key]?.click()}
                            >
                                {state.uploading ? (
                                    <div className="flex items-center gap-2">
                                        <div className="h-5 w-5 animate-spin rounded-full border-2 border-border border-t-primary" />
                                        <span className="text-sm text-muted-foreground">Uploading...</span>
                                    </div>
                                ) : (
                                    <>
                                        <span className="text-2xl">📁</span>
                                        <p className="text-sm text-muted-foreground">Drag & drop or click to upload</p>
                                        <p className="text-xs text-muted-foreground">Images only</p>
                                    </>
                                )}
                                <input
                                    ref={(el) => {
                                        inputRefs.current[zone.key] = el;
                                    }}
                                    type="file"
                                    accept="image/*"
                                    multiple
                                    className="hidden"
                                    onChange={(e) => handleFileChange(e, zone.key)}
                                />
                            </div>

                            {state.files.length > 0 && (
                                <div className="flex flex-wrap gap-3">
                                    {state.files.map((file) => (
                                        <div key={file.assetId} className="relative">
                                            <img
                                                src={file.previewUrl}
                                                alt={file.name}
                                                className="h-16 w-16 rounded-md border border-border object-cover"
                                            />
                                            <p className="mt-1 max-w-[64px] truncate text-xs text-muted-foreground">
                                                {file.name}
                                            </p>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    );
                })}
            </div>

            <div className="flex items-center justify-between">
                <Button variant="ghost" onClick={() => router.push('/onboarding/step-4')}>
                    Back
                </Button>
                <Button onClick={handleContinue} disabled={continuing}>
                    {continuing ? 'Saving...' : 'Continue'}
                </Button>
            </div>
        </div>
    );
}
