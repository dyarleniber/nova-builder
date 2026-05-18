'use client';

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { PlusCircle, Pencil, Trash2 } from 'lucide-react';
import {
    CreateImportantDateSchema,
    PatchImportantDateSchema,
    type CreateImportantDateInput,
    type PatchImportantDateInput
} from '@nova-builder/validators';
import type { ImportantDate } from '@nova-builder/types';
import { listImportantDates, createImportantDate, patchImportantDate, deleteImportantDate } from '@/lib/api/strategy';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Label } from '@/components/ui/Label';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';

const TYPE_BADGE_CLASSES: Record<ImportantDate['type'], string> = {
    promote: 'bg-info/10 text-info border border-info/30',
    celebrate: 'bg-success/10 text-success border border-success/30',
    remind: 'bg-warning/10 text-warning border border-warning/30'
};

const TYPE_LABELS: Record<ImportantDate['type'], string> = {
    promote: 'Promote',
    celebrate: 'Celebrate',
    remind: 'Reminder'
};

type FormMode = { kind: 'create' } | { kind: 'edit'; date: ImportantDate };

export default function ImportantDatesPage() {
    const queryClient = useQueryClient();
    const [formMode, setFormMode] = useState<FormMode | null>(null);
    const [deleteTarget, setDeleteTarget] = useState<ImportantDate | null>(null);

    const { data: dates = [], isLoading } = useQuery({
        queryKey: ['important-dates'],
        queryFn: listImportantDates
    });

    const createMutation = useMutation({
        mutationFn: createImportantDate,
        onSuccess: async () => {
            await queryClient.invalidateQueries({ queryKey: ['important-dates'] });
            toast.success('Date added.');
            setFormMode(null);
        },
        onError: () => toast.error("Couldn't add date. Try again?")
    });

    const patchMutation = useMutation({
        mutationFn: ({ id, data }: { id: string; data: PatchImportantDateInput }) => patchImportantDate(id, data),
        onSuccess: async () => {
            await queryClient.invalidateQueries({ queryKey: ['important-dates'] });
            toast.success('Date updated.');
            setFormMode(null);
        },
        onError: () => toast.error("Couldn't update date. Try again?")
    });

    const deleteMutation = useMutation({
        mutationFn: (id: string) => deleteImportantDate(id),
        onSuccess: async () => {
            await queryClient.invalidateQueries({ queryKey: ['important-dates'] });
            toast.success('Date removed.');
            setDeleteTarget(null);
        },
        onError: () => toast.error("Couldn't delete date. Try again?")
    });

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-2xl font-semibold">Important dates</h1>
                    <p className="mt-1 text-sm text-muted-foreground">
                        Holidays, launches, and events to plan your content around.
                    </p>
                </div>
                <Button size="sm" onClick={() => setFormMode({ kind: 'create' })}>
                    <PlusCircle className="mr-2 h-4 w-4" />
                    Add date
                </Button>
            </div>

            {formMode !== null && (
                <DateForm
                    mode={formMode}
                    onSubmit={(data) => {
                        if (formMode.kind === 'create') {
                            createMutation.mutate(data as CreateImportantDateInput);
                        } else {
                            patchMutation.mutate({ id: formMode.date.id, data });
                        }
                    }}
                    onCancel={() => setFormMode(null)}
                    isPending={createMutation.isPending || patchMutation.isPending}
                />
            )}

            {isLoading && (
                <div className="space-y-3">
                    {[1, 2, 3].map((i) => (
                        <div key={i} className="h-16 animate-pulse rounded-lg bg-muted" />
                    ))}
                </div>
            )}

            {!isLoading && dates.length === 0 && formMode === null && (
                <div className="rounded-lg border border-border bg-card p-8 text-center">
                    <p className="text-base font-medium">No important dates yet.</p>
                    <p className="mt-1 text-sm text-muted-foreground">
                        Add dates like product launches, holidays, or events so AI can plan posts around them.
                    </p>
                    <Button className="mt-4" size="sm" onClick={() => setFormMode({ kind: 'create' })}>
                        Add your first date
                    </Button>
                </div>
            )}

            {dates.length > 0 && (
                <ul className="divide-y divide-border rounded-lg border border-border bg-card">
                    {dates.map((date) => (
                        <li key={date.id} className="flex items-center justify-between px-4 py-4">
                            <div className="flex items-center gap-4">
                                <div>
                                    <p className="text-sm font-medium">{date.label}</p>
                                    <p className="text-sm text-muted-foreground">
                                        {new Date(date.date).toLocaleDateString(undefined, {
                                            year: 'numeric',
                                            month: 'long',
                                            day: 'numeric',
                                            timeZone: 'UTC'
                                        })}
                                    </p>
                                </div>
                                <span
                                    className={`rounded-sm px-2 py-0.5 text-xs font-medium ${TYPE_BADGE_CLASSES[date.type]}`}
                                >
                                    {TYPE_LABELS[date.type]}
                                </span>
                            </div>
                            <div className="flex items-center gap-1">
                                <Button
                                    variant="ghost"
                                    size="icon"
                                    aria-label={`Edit ${date.label}`}
                                    onClick={() => setFormMode({ kind: 'edit', date })}
                                >
                                    <Pencil className="h-4 w-4" />
                                </Button>
                                <Button
                                    variant="ghost"
                                    size="icon"
                                    aria-label={`Delete ${date.label}`}
                                    onClick={() => setDeleteTarget(date)}
                                >
                                    <Trash2 className="h-4 w-4 text-destructive" />
                                </Button>
                            </div>
                        </li>
                    ))}
                </ul>
            )}

            {deleteTarget && (
                <ConfirmDialog
                    title={`Delete "${deleteTarget.label}"?`}
                    description="This date will be removed. This can't be undone."
                    confirmLabel="Delete date"
                    loading={deleteMutation.isPending}
                    onConfirm={() => deleteMutation.mutate(deleteTarget.id)}
                    onCancel={() => setDeleteTarget(null)}
                />
            )}
        </div>
    );
}

interface DateFormProps {
    mode: FormMode;
    onSubmit: (data: CreateImportantDateInput | PatchImportantDateInput) => void;
    onCancel: () => void;
    isPending: boolean;
}

const DateForm = ({ mode, onSubmit, onCancel, isPending }: DateFormProps) => {
    if (mode.kind === 'edit') {
        return <EditDateForm date={mode.date} onSubmit={onSubmit} onCancel={onCancel} isPending={isPending} />;
    }
    return <CreateDateForm onSubmit={onSubmit} onCancel={onCancel} isPending={isPending} />;
};

interface CreateDateFormProps {
    onSubmit: (data: CreateImportantDateInput) => void;
    onCancel: () => void;
    isPending: boolean;
}

const CreateDateForm = ({ onSubmit, onCancel, isPending }: CreateDateFormProps) => {
    const {
        register,
        handleSubmit,
        formState: { errors }
    } = useForm<CreateImportantDateInput>({
        resolver: zodResolver(CreateImportantDateSchema),
        defaultValues: { label: '', date: '', type: 'remind' }
    });

    return (
        <DateFormBody
            title="Add a date"
            submitLabel="Add date"
            register={register}
            errors={errors}
            handleSubmit={handleSubmit(onSubmit)}
            onCancel={onCancel}
            isPending={isPending}
        />
    );
};

interface EditDateFormProps {
    date: ImportantDate;
    onSubmit: (data: PatchImportantDateInput) => void;
    onCancel: () => void;
    isPending: boolean;
}

const EditDateForm = ({ date, onSubmit, onCancel, isPending }: EditDateFormProps) => {
    const {
        register,
        handleSubmit,
        formState: { errors }
    } = useForm<PatchImportantDateInput>({
        resolver: zodResolver(PatchImportantDateSchema),
        defaultValues: { label: date.label, date: date.date, type: date.type }
    });

    return (
        <DateFormBody
            title="Edit date"
            submitLabel="Save changes"
            register={register}
            errors={errors}
            handleSubmit={handleSubmit(onSubmit)}
            onCancel={onCancel}
            isPending={isPending}
        />
    );
};

interface DateFormBodyProps {
    title: string;
    submitLabel: string;
    register:
        | ReturnType<typeof useForm<CreateImportantDateInput>>['register']
        | ReturnType<typeof useForm<PatchImportantDateInput>>['register'];
    errors: ReturnType<typeof useForm<CreateImportantDateInput>>['formState']['errors'];
    handleSubmit: (e?: React.BaseSyntheticEvent) => void;
    onCancel: () => void;
    isPending: boolean;
}

const DateFormBody = ({
    title,
    submitLabel,
    register,
    errors,
    handleSubmit,
    onCancel,
    isPending
}: DateFormBodyProps) => (
    <div className="rounded-lg border border-border bg-card p-6 shadow-sm">
        <h2 className="text-base font-semibold">{title}</h2>
        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
            <div className="space-y-1">
                <Label htmlFor="label">Label</Label>
                <Input id="label" placeholder="e.g. Summer sale launch" {...register('label')} />
                {errors.label && <p className="text-sm text-destructive">{errors.label.message}</p>}
            </div>

            <div className="space-y-1">
                <Label htmlFor="date">Date</Label>
                <Input id="date" type="date" {...register('date')} />
                {errors.date && <p className="text-sm text-destructive">{errors.date.message}</p>}
            </div>

            <div className="space-y-1">
                <Label htmlFor="type">Type</Label>
                <select
                    id="type"
                    {...register('type')}
                    className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                >
                    <option value="promote">Promote</option>
                    <option value="celebrate">Celebrate</option>
                    <option value="remind">Reminder</option>
                </select>
                {errors.type && <p className="text-sm text-destructive">{errors.type.message}</p>}
            </div>

            <div className="flex gap-3">
                <Button type="submit" size="sm" disabled={isPending}>
                    {isPending ? 'Saving…' : submitLabel}
                </Button>
                <Button type="button" variant="ghost" size="sm" onClick={onCancel}>
                    Cancel
                </Button>
            </div>
        </form>
    </div>
);
