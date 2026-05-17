'use client';

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import type { Product } from '@nova-builder/types';
import { CreateProductSchema } from '@nova-builder/validators';
import type { CreateProductInput, PatchProductInput } from '@nova-builder/validators';
import { postBrandKitProduct, patchBrandKitProduct, deleteBrandKitProduct } from '@/lib/api/brandKit';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Label } from '@/components/ui/Label';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';

interface Props {
    initialProducts: Product[];
}

const ProductForm = ({
    defaultValues,
    onSubmit,
    onCancel,
    saving
}: {
    defaultValues?: Partial<CreateProductInput>;
    onSubmit: (data: CreateProductInput) => void;
    onCancel: () => void;
    saving: boolean;
}) => {
    const {
        register,
        handleSubmit,
        formState: { errors }
    } = useForm<CreateProductInput>({
        resolver: zodResolver(CreateProductSchema),
        defaultValues: { promoteInNextCampaign: false, ...defaultValues }
    });

    return (
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-3 rounded-lg border border-border bg-card p-4">
            <div className="space-y-1">
                <Label htmlFor="name">Name</Label>
                <Input id="name" placeholder="Product or service name" {...register('name')} />
                {errors.name && <p className="text-xs text-destructive">{errors.name.message}</p>}
            </div>
            <div className="space-y-1">
                <Label htmlFor="description">Description</Label>
                <Input id="description" placeholder="Brief description" {...register('description')} />
            </div>
            <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                    <Label htmlFor="price">Price</Label>
                    <Input id="price" placeholder="e.g. $49/mo" {...register('price')} />
                </div>
                <div className="space-y-1">
                    <Label htmlFor="url">URL</Label>
                    <Input id="url" placeholder="https://..." {...register('url')} />
                </div>
            </div>
            <div className="flex items-center gap-2">
                <input
                    type="checkbox"
                    id="promoteInNextCampaign"
                    className="h-4 w-4 rounded border-input"
                    {...register('promoteInNextCampaign')}
                />
                <Label htmlFor="promoteInNextCampaign" className="cursor-pointer font-normal">
                    Promote in next campaign
                </Label>
            </div>
            <div className="flex justify-end gap-2 pt-1">
                <Button type="button" variant="ghost" size="sm" onClick={onCancel}>
                    Cancel
                </Button>
                <Button type="submit" size="sm" disabled={saving}>
                    {saving ? 'Saving…' : 'Save'}
                </Button>
            </div>
        </form>
    );
};

const ProductRow = ({
    product,
    onEdit,
    onDelete,
    onTogglePromote
}: {
    product: Product;
    onEdit: () => void;
    onDelete: () => void;
    onTogglePromote: () => void;
}) => (
    <div className="flex items-center justify-between rounded-lg border border-border bg-card p-4">
        <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
                <p className="truncate font-medium">{product.name}</p>
                {product.promoteInNextCampaign && (
                    <span className="shrink-0 rounded-full bg-primary/10 px-2 py-0.5 text-xs font-medium text-primary">
                        Promoted
                    </span>
                )}
            </div>
            {product.description && (
                <p className="mt-0.5 truncate text-sm text-muted-foreground">{product.description}</p>
            )}
            {product.price && <p className="mt-0.5 text-sm text-muted-foreground">{product.price}</p>}
        </div>
        <div className="ml-4 flex shrink-0 items-center gap-2">
            <Button variant="ghost" size="sm" onClick={onTogglePromote}>
                {product.promoteInNextCampaign ? 'Unmark' : 'Promote'}
            </Button>
            <Button variant="ghost" size="sm" onClick={onEdit}>
                Edit
            </Button>
            <Button variant="ghost" size="sm" onClick={onDelete} className="text-destructive hover:text-destructive">
                Delete
            </Button>
        </div>
    </div>
);

export const ProductList = ({ initialProducts }: Props) => {
    const [products, setProducts] = useState<Product[]>(initialProducts);
    const [showAddForm, setShowAddForm] = useState(false);
    const [editingId, setEditingId] = useState<string | null>(null);
    const [deletingId, setDeletingId] = useState<string | null>(null);
    const [saving, setSaving] = useState(false);

    const handleAdd = async (data: CreateProductInput) => {
        setSaving(true);
        try {
            const created = await postBrandKitProduct(data);
            setProducts((prev) => [...prev, created]);
            setShowAddForm(false);
            toast.success('Product added.');
        } catch {
            toast.error('Failed to add product. Please try again.');
        } finally {
            setSaving(false);
        }
    };

    const handleEdit = async (productId: string, data: PatchProductInput) => {
        setSaving(true);
        try {
            const updated = await patchBrandKitProduct(productId, data);
            setProducts((prev) => prev.map((p) => (p.id === productId ? updated : p)));
            setEditingId(null);
            toast.success('Product updated.');
        } catch {
            toast.error('Failed to update product. Please try again.');
        } finally {
            setSaving(false);
        }
    };

    const handleDelete = async (productId: string) => {
        setSaving(true);
        try {
            await deleteBrandKitProduct(productId);
            setProducts((prev) => prev.filter((p) => p.id !== productId));
            setDeletingId(null);
            toast.success('Product deleted.');
        } catch {
            toast.error('Failed to delete product. Please try again.');
        } finally {
            setSaving(false);
        }
    };

    const handleTogglePromote = async (product: Product) => {
        try {
            const updated = await patchBrandKitProduct(product.id, {
                promoteInNextCampaign: !product.promoteInNextCampaign
            });
            setProducts((prev) => prev.map((p) => (p.id === product.id ? updated : p)));
        } catch {
            toast.error('Failed to update product.');
        }
    };

    const productBeingDeleted = products.find((p) => p.id === deletingId);

    return (
        <div className="space-y-3">
            {products.length === 0 && !showAddForm && (
                <p className="rounded-lg border border-dashed border-border py-12 text-center text-sm text-muted-foreground">
                    No products yet. Add your first one.
                </p>
            )}

            {products.map((product) =>
                editingId === product.id ? (
                    <ProductForm
                        key={product.id}
                        defaultValues={{
                            name: product.name,
                            description: product.description ?? undefined,
                            price: product.price ?? undefined,
                            url: product.url ?? undefined,
                            promoteInNextCampaign: product.promoteInNextCampaign
                        }}
                        onSubmit={(data) => void handleEdit(product.id, data)}
                        onCancel={() => setEditingId(null)}
                        saving={saving}
                    />
                ) : (
                    <ProductRow
                        key={product.id}
                        product={product}
                        onEdit={() => setEditingId(product.id)}
                        onDelete={() => setDeletingId(product.id)}
                        onTogglePromote={() => void handleTogglePromote(product)}
                    />
                )
            )}

            {showAddForm && (
                <ProductForm
                    onSubmit={(data) => void handleAdd(data)}
                    onCancel={() => setShowAddForm(false)}
                    saving={saving}
                />
            )}

            {!showAddForm && (
                <Button variant="ghost" onClick={() => setShowAddForm(true)} className="w-full border border-dashed">
                    + Add product or service
                </Button>
            )}

            {deletingId && productBeingDeleted && (
                <ConfirmDialog
                    title="Delete product"
                    description={`Are you sure you want to delete "${productBeingDeleted.name}"? This cannot be undone.`}
                    onConfirm={() => void handleDelete(deletingId)}
                    onCancel={() => setDeletingId(null)}
                    loading={saving}
                />
            )}
        </div>
    );
};
