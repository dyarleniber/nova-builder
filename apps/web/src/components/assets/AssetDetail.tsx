'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import { toast } from 'sonner';
import type { Asset, AssetCategory } from '@nova-builder/types';
import { patchAsset, deleteAsset } from '@/lib/api/assets';
import { Button } from '@/components/ui/Button';
import { Label } from '@/components/ui/Label';
import { Input } from '@/components/ui/Input';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';

const CATEGORIES: AssetCategory[] = ['logo', 'product', 'team', 'lifestyle', 'background', 'other'];

interface Props {
    asset: Asset;
}

export const AssetDetail = ({ asset: initialAsset }: Props) => {
    const router = useRouter();
    const [asset, setAsset] = useState<Asset>(initialAsset);
    const [editing, setEditing] = useState(false);
    const [category, setCategory] = useState<AssetCategory>(initialAsset.category);
    const [tagsInput, setTagsInput] = useState(initialAsset.tags.join(', '));
    const [saving, setSaving] = useState(false);
    const [confirmDelete, setConfirmDelete] = useState(false);
    const [deleting, setDeleting] = useState(false);

    const handleSave = async () => {
        setSaving(true);
        try {
            const tags = tagsInput
                .split(',')
                .map((t) => t.trim())
                .filter(Boolean);
            const updated = await patchAsset(asset.id, { category, tags });
            setAsset(updated);
            setEditing(false);
            toast.success('Asset updated.');
        } catch {
            toast.error('Failed to update asset. Please try again.');
        } finally {
            setSaving(false);
        }
    };

    const handleDelete = async () => {
        setDeleting(true);
        try {
            await deleteAsset(asset.id);
            toast.success('Asset deleted.');
            router.push('/assets');
        } catch {
            toast.error('Failed to delete asset. Please try again.');
            setDeleting(false);
            setConfirmDelete(false);
        }
    };

    const formatBytes = (bytes: number) => {
        if (bytes < 1024) return `${bytes} B`;
        if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
        return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
    };

    return (
        <div className="space-y-6">
            <div className="flex items-center gap-3">
                <Button variant="ghost" size="sm" onClick={() => router.push('/assets')}>
                    ← Back
                </Button>
                <h1 className="text-xl font-semibold truncate">{asset.filename}</h1>
            </div>

            <div className="grid gap-6 lg:grid-cols-2">
                <div className="aspect-square overflow-hidden rounded-lg border border-border bg-muted">
                    {asset.publicUrl ? (
                        <div className="relative h-full w-full">
                            <Image
                                src={asset.publicUrl}
                                alt={asset.filename}
                                fill
                                className="object-contain"
                                sizes="(max-width: 1024px) 100vw, 50vw"
                            />
                        </div>
                    ) : (
                        <div className="flex h-full items-center justify-center">
                            <p className="text-sm text-muted-foreground">Processing…</p>
                        </div>
                    )}
                </div>

                <div className="space-y-5">
                    <div className="rounded-lg border border-border bg-card p-4">
                        <div className="flex items-center justify-between">
                            <h2 className="text-sm font-semibold">Details</h2>
                            {!editing ? (
                                <Button variant="ghost" size="sm" onClick={() => setEditing(true)}>
                                    Edit
                                </Button>
                            ) : (
                                <div className="flex gap-2">
                                    <Button
                                        variant="ghost"
                                        size="sm"
                                        onClick={() => {
                                            setEditing(false);
                                            setCategory(asset.category);
                                            setTagsInput(asset.tags.join(', '));
                                        }}
                                    >
                                        Cancel
                                    </Button>
                                    <Button size="sm" onClick={() => void handleSave()} disabled={saving}>
                                        {saving ? 'Saving…' : 'Save'}
                                    </Button>
                                </div>
                            )}
                        </div>

                        <div className="mt-4 space-y-3">
                            <div>
                                <p className="text-xs text-muted-foreground">Filename</p>
                                <p className="mt-0.5 text-sm">{asset.filename}</p>
                            </div>
                            <div>
                                <p className="text-xs text-muted-foreground">Size</p>
                                <p className="mt-0.5 text-sm">{formatBytes(asset.sizeBytes)}</p>
                            </div>
                            <div>
                                <p className="text-xs text-muted-foreground">Type</p>
                                <p className="mt-0.5 text-sm">{asset.mimeType}</p>
                            </div>
                            <div>
                                <p className="text-xs text-muted-foreground">Status</p>
                                <p className="mt-0.5 text-sm capitalize">{asset.status}</p>
                            </div>

                            {editing ? (
                                <>
                                    <div className="space-y-1">
                                        <Label htmlFor="category">Category</Label>
                                        <select
                                            id="category"
                                            value={category}
                                            onChange={(e) => setCategory(e.target.value as AssetCategory)}
                                            className="flex w-full rounded-md border border-input bg-background px-3 py-2 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                                        >
                                            {CATEGORIES.map((c) => (
                                                <option key={c} value={c} className="capitalize">
                                                    {c.charAt(0).toUpperCase() + c.slice(1)}
                                                </option>
                                            ))}
                                        </select>
                                    </div>
                                    <div className="space-y-1">
                                        <Label htmlFor="tags">Tags (comma-separated)</Label>
                                        <Input
                                            id="tags"
                                            value={tagsInput}
                                            onChange={(e) => setTagsInput(e.target.value)}
                                            placeholder="e.g. summer, sale"
                                        />
                                    </div>
                                </>
                            ) : (
                                <>
                                    <div>
                                        <p className="text-xs text-muted-foreground">Category</p>
                                        <p className="mt-0.5 text-sm capitalize">{asset.category}</p>
                                    </div>
                                    <div>
                                        <p className="text-xs text-muted-foreground">Tags</p>
                                        <p className="mt-0.5 text-sm">
                                            {asset.tags.length > 0 ? (
                                                asset.tags.join(', ')
                                            ) : (
                                                <span className="italic text-muted-foreground">None</span>
                                            )}
                                        </p>
                                    </div>
                                </>
                            )}
                        </div>
                    </div>

                    <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setConfirmDelete(true)}
                        className="text-destructive hover:text-destructive"
                    >
                        Delete asset
                    </Button>
                </div>
            </div>

            {confirmDelete && (
                <ConfirmDialog
                    title="Delete asset"
                    description={`Are you sure you want to delete "${asset.filename}"? This cannot be undone.`}
                    onConfirm={() => void handleDelete()}
                    onCancel={() => setConfirmDelete(false)}
                    loading={deleting}
                />
            )}
        </div>
    );
};
