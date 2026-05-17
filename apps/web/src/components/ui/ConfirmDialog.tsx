'use client';

import { Button } from './Button';

interface Props {
    title: string;
    description: string;
    onConfirm: () => void;
    onCancel: () => void;
    loading?: boolean;
    confirmLabel?: string;
}

export const ConfirmDialog = ({ title, description, onConfirm, onCancel, loading, confirmLabel = 'Delete' }: Props) => (
    <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="confirm-title"
        className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
    >
        <div className="w-full max-w-sm rounded-lg border border-border bg-card p-6 shadow-lg">
            <h2 id="confirm-title" className="text-base font-semibold">
                {title}
            </h2>
            <p className="mt-2 text-sm text-muted-foreground">{description}</p>
            <div className="mt-6 flex justify-end gap-3">
                <Button variant="ghost" size="sm" onClick={onCancel} disabled={loading}>
                    Cancel
                </Button>
                <Button
                    size="sm"
                    onClick={onConfirm}
                    disabled={loading}
                    className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                >
                    {loading ? 'Deleting…' : confirmLabel}
                </Button>
            </div>
        </div>
    </div>
);
