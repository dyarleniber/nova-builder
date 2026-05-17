'use client';

import { useState, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import Image from 'next/image';
import type { Asset, AssetCategory } from '@nova-builder/types';
import { getAssets, postAssetUploadUrl, postAssetConfirm, deleteAsset } from '@/lib/api/assets';
import { Button } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';

const CATEGORIES: { value: AssetCategory | ''; label: string }[] = [
    { value: '', label: 'All' },
    { value: 'logo', label: 'Logo' },
    { value: 'product', label: 'Product' },
    { value: 'team', label: 'Team' },
    { value: 'lifestyle', label: 'Lifestyle' },
    { value: 'background', label: 'Background' },
    { value: 'other', label: 'Other' }
];

interface Props {
    initialAssets: Asset[];
}

export const AssetGrid = ({ initialAssets }: Props) => {
    const router = useRouter();
    const fileInputRef = useRef<HTMLInputElement>(null);
    const [assets, setAssets] = useState<Asset[]>(initialAssets);
    const [categoryFilter, setCategoryFilter] = useState<AssetCategory | ''>('');
    const [selected, setSelected] = useState<Set<string>>(() => new Set());
    const [uploading, setUploading] = useState(false);
    const [deletingIds, setDeletingIds] = useState<string[] | null>(null);

    const filtered = categoryFilter ? assets.filter((a) => a.category === categoryFilter) : assets;

    const reload = async (category: AssetCategory | '') => {
        const fresh = await getAssets(category ? { category } : {});
        setAssets(fresh);
    };

    const handleCategoryChange = async (value: AssetCategory | '') => {
        setCategoryFilter(value);
        setSelected(new Set());
        await reload(value);
    };

    const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const files = Array.from(e.target.files ?? []);
        if (files.length === 0) return;

        setUploading(true);
        try {
            for (const file of files) {
                const { assetId, uploadUrl } = await postAssetUploadUrl({
                    filename: file.name,
                    mimeType: file.type,
                    sizeBytes: file.size,
                    category: 'other'
                });

                await fetch(uploadUrl, {
                    method: 'PUT',
                    body: file,
                    headers: { 'Content-Type': file.type }
                });

                const confirmed = await postAssetConfirm(assetId);
                setAssets((prev) => [confirmed, ...prev]);
            }
            toast.success(files.length === 1 ? 'Asset uploaded.' : `${files.length} assets uploaded.`);
        } catch {
            toast.error('Upload failed. Please try again.');
        } finally {
            setUploading(false);
            if (fileInputRef.current) fileInputRef.current.value = '';
        }
    };

    const toggleSelect = (id: string) => {
        setSelected((prev) => {
            const next = new Set(prev);
            if (next.has(id)) next.delete(id);
            else next.add(id);
            return next;
        });
    };

    const handleBulkDelete = async () => {
        if (!deletingIds) return;
        try {
            await Promise.all(deletingIds.map((id) => deleteAsset(id)));
            setAssets((prev) => prev.filter((a) => !deletingIds.includes(a.id)));
            setSelected(new Set());
            setDeletingIds(null);
            toast.success(`${deletingIds.length} asset${deletingIds.length > 1 ? 's' : ''} deleted.`);
        } catch {
            toast.error('Failed to delete assets. Please try again.');
            setDeletingIds(null);
        }
    };

    return (
        <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap gap-2">
                    {CATEGORIES.map(({ value, label }) => (
                        <button
                            type="button"
                            key={value}
                            onClick={() => void handleCategoryChange(value)}
                            className={`rounded-full px-3 py-1 text-sm transition-colors ${
                                categoryFilter === value
                                    ? 'bg-primary text-primary-foreground'
                                    : 'bg-muted text-muted-foreground hover:bg-muted/80'
                            }`}
                        >
                            {label}
                        </button>
                    ))}
                </div>
                <div className="flex gap-2">
                    {selected.size > 0 && (
                        <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setDeletingIds(Array.from(selected))}
                            className="text-destructive hover:text-destructive"
                        >
                            Delete {selected.size} selected
                        </Button>
                    )}
                    <Button size="sm" onClick={() => fileInputRef.current?.click()} disabled={uploading}>
                        {uploading ? 'Uploading…' : '+ Upload'}
                    </Button>
                    <input
                        ref={fileInputRef}
                        type="file"
                        accept="image/*"
                        multiple
                        className="hidden"
                        onChange={(e) => void handleFileChange(e)}
                    />
                </div>
            </div>

            {filtered.length === 0 ? (
                <div className="rounded-lg border border-dashed border-border py-16 text-center">
                    <p className="text-sm text-muted-foreground">No assets yet. Upload your first one.</p>
                    <Button
                        variant="ghost"
                        size="sm"
                        className="mt-3"
                        onClick={() => fileInputRef.current?.click()}
                        disabled={uploading}
                    >
                        Upload
                    </Button>
                </div>
            ) : (
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
                    {filtered.map((asset) => (
                        <div
                            key={asset.id}
                            className={`group relative aspect-square overflow-hidden rounded-lg border transition-colors ${
                                selected.has(asset.id) ? 'border-primary ring-2 ring-primary' : 'border-border'
                            }`}
                        >
                            {asset.publicUrl ? (
                                <Image
                                    src={asset.publicUrl}
                                    alt={asset.filename}
                                    fill
                                    className="object-cover"
                                    sizes="(max-width: 640px) 50vw, (max-width: 768px) 33vw, 20vw"
                                />
                            ) : (
                                <div className="flex h-full items-center justify-center bg-muted">
                                    <span className="text-xs text-muted-foreground">Processing…</span>
                                </div>
                            )}
                            <div className="absolute inset-0 flex flex-col justify-between p-2 opacity-0 transition-opacity group-hover:opacity-100">
                                <input
                                    type="checkbox"
                                    checked={selected.has(asset.id)}
                                    onChange={() => toggleSelect(asset.id)}
                                    onClick={(e) => e.stopPropagation()}
                                    className="h-4 w-4 self-start rounded border-white"
                                />
                                <div className="flex justify-between gap-1">
                                    <button
                                        type="button"
                                        onClick={() => router.push(`/assets/${asset.id}`)}
                                        className="flex-1 rounded bg-black/60 px-2 py-1 text-xs text-white hover:bg-black/80"
                                    >
                                        View
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setDeletingIds([asset.id])}
                                        className="rounded bg-black/60 px-2 py-1 text-xs text-white hover:bg-destructive"
                                    >
                                        ×
                                    </button>
                                </div>
                            </div>
                            <div className="absolute bottom-0 left-0 right-0 bg-black/40 px-2 py-1 text-xs text-white opacity-0 transition-opacity group-hover:opacity-100">
                                <span className="block truncate">{asset.filename}</span>
                                <span className="text-white/70 capitalize">{asset.category}</span>
                            </div>
                        </div>
                    ))}
                </div>
            )}

            {deletingIds && (
                <ConfirmDialog
                    title="Delete asset"
                    description={
                        deletingIds.length === 1
                            ? 'Are you sure you want to delete this asset? This cannot be undone.'
                            : `Are you sure you want to delete ${deletingIds.length} assets? This cannot be undone.`
                    }
                    onConfirm={() => void handleBulkDelete()}
                    onCancel={() => setDeletingIds(null)}
                />
            )}
        </div>
    );
};
