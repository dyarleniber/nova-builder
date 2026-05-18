'use client';

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useQuery, useMutation } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { UpdateProfileSchema, type UpdateProfileInput } from '@nova-builder/validators';
import { getMe, patchMe } from '@/lib/api/me';
import { authClient } from '@/lib/auth/client';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Label } from '@/components/ui/Label';

const COMMON_TIMEZONES = [
    'UTC',
    'America/New_York',
    'America/Chicago',
    'America/Denver',
    'America/Los_Angeles',
    'America/Sao_Paulo',
    'Europe/London',
    'Europe/Paris',
    'Europe/Berlin',
    'Europe/Rome',
    'Europe/Zurich',
    'Asia/Dubai',
    'Asia/Kolkata',
    'Asia/Singapore',
    'Asia/Tokyo',
    'Australia/Sydney',
    'Pacific/Auckland'
];

const LOCALE_OPTIONS = [
    { value: 'en', label: 'English' },
    { value: 'de', label: 'Deutsch' },
    { value: 'fr', label: 'Français' },
    { value: 'it', label: 'Italiano' },
    { value: 'es', label: 'Español' },
    { value: 'pt', label: 'Português' }
];

export default function SettingsPage() {
    const router = useRouter();
    const [emailChangeState, setEmailChangeState] = useState<'idle' | 'pending' | 'sent'>('idle');
    const [newEmail, setNewEmail] = useState('');

    const { data: me, isLoading } = useQuery({
        queryKey: ['me'],
        queryFn: getMe
    });

    const patchMutation = useMutation({
        mutationFn: patchMe,
        onSuccess: () => toast.success('Settings saved.'),
        onError: () => toast.error("Couldn't save. Try again?")
    });

    const {
        register,
        handleSubmit,
        formState: { errors }
    } = useForm<UpdateProfileInput>({
        resolver: zodResolver(UpdateProfileSchema),
        values: me
            ? {
                  name: me.user.name ?? '',
                  locale: me.user.locale,
                  timezone: me.user.timezone,
                  notificationPreferences: me.user.notificationPreferences ?? {
                      channels: { email: true, inApp: true },
                      events: { postsReady: true, postsPublished: true, failures: true, weeklyDigest: false }
                  }
              }
            : undefined
    });

    const handleEmailChange = async () => {
        if (!newEmail.trim()) return;
        setEmailChangeState('pending');
        try {
            await authClient.changeEmail({ newEmail: newEmail.trim() });
            setEmailChangeState('sent');
        } catch {
            setEmailChangeState('idle');
            toast.error("Couldn't send verification email. Try again?");
        }
    };

    const handleRevokeAllSessions = async () => {
        await authClient.revokeSessions();
        toast.success('Signed out of all devices.');
        router.push('/sign-in');
    };

    if (isLoading) {
        return (
            <div className="space-y-6">
                <SettingsHeader />
                <div className="h-64 animate-pulse rounded-lg bg-muted" />
            </div>
        );
    }

    if (!me) return null;

    return (
        <div className="space-y-8">
            <SettingsHeader />

            <form onSubmit={handleSubmit((data) => patchMutation.mutate(data))} className="space-y-8">
                <section className="rounded-lg border border-border bg-card p-6 shadow-sm">
                    <h2 className="text-lg font-semibold">Profile</h2>
                    <div className="mt-4 space-y-4">
                        <div className="space-y-1">
                            <Label htmlFor="name">Name</Label>
                            <Input id="name" placeholder="Your name" {...register('name')} />
                            {errors.name && <p className="text-sm text-destructive">{errors.name.message}</p>}
                        </div>

                        <div className="space-y-1">
                            <Label htmlFor="locale">Language</Label>
                            <select
                                id="locale"
                                {...register('locale')}
                                className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                            >
                                {LOCALE_OPTIONS.map((opt) => (
                                    <option key={opt.value} value={opt.value}>
                                        {opt.label}
                                    </option>
                                ))}
                            </select>
                            {errors.locale && <p className="text-sm text-destructive">{errors.locale.message}</p>}
                        </div>

                        <div className="space-y-1">
                            <Label htmlFor="timezone">Timezone</Label>
                            <select
                                id="timezone"
                                {...register('timezone')}
                                className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                            >
                                {COMMON_TIMEZONES.map((tz) => (
                                    <option key={tz} value={tz}>
                                        {tz}
                                    </option>
                                ))}
                            </select>
                            {errors.timezone && <p className="text-sm text-destructive">{errors.timezone.message}</p>}
                        </div>
                    </div>
                </section>

                <section className="rounded-lg border border-border bg-card p-6 shadow-sm">
                    <h2 className="text-lg font-semibold">Notifications</h2>
                    <p className="mt-1 text-sm text-muted-foreground">Choose when and how you hear from us.</p>

                    <div className="mt-4 space-y-4">
                        <fieldset>
                            <legend className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                                Channels
                            </legend>
                            <div className="mt-2 space-y-2">
                                <label className="flex items-center gap-2 text-sm">
                                    <input
                                        type="checkbox"
                                        className="h-4 w-4 rounded border-input"
                                        {...register('notificationPreferences.channels.email')}
                                    />
                                    Email
                                </label>
                                <label className="flex items-center gap-2 text-sm">
                                    <input
                                        type="checkbox"
                                        className="h-4 w-4 rounded border-input"
                                        {...register('notificationPreferences.channels.inApp')}
                                    />
                                    In-app
                                </label>
                            </div>
                        </fieldset>

                        <fieldset>
                            <legend className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                                Events
                            </legend>
                            <div className="mt-2 space-y-2">
                                <label className="flex items-center gap-2 text-sm">
                                    <input
                                        type="checkbox"
                                        className="h-4 w-4 rounded border-input"
                                        {...register('notificationPreferences.events.postsReady')}
                                    />
                                    Posts ready for review
                                </label>
                                <label className="flex items-center gap-2 text-sm">
                                    <input
                                        type="checkbox"
                                        className="h-4 w-4 rounded border-input"
                                        {...register('notificationPreferences.events.postsPublished')}
                                    />
                                    Posts published
                                </label>
                                <label className="flex items-center gap-2 text-sm">
                                    <input
                                        type="checkbox"
                                        className="h-4 w-4 rounded border-input"
                                        {...register('notificationPreferences.events.failures')}
                                    />
                                    Failures and errors
                                </label>
                                <label className="flex items-center gap-2 text-sm">
                                    <input
                                        type="checkbox"
                                        className="h-4 w-4 rounded border-input"
                                        {...register('notificationPreferences.events.weeklyDigest')}
                                    />
                                    Weekly digest
                                </label>
                            </div>
                        </fieldset>
                    </div>
                </section>

                <Button type="submit" disabled={patchMutation.isPending}>
                    {patchMutation.isPending ? 'Saving…' : 'Save settings'}
                </Button>
            </form>

            <section className="rounded-lg border border-border bg-card p-6 shadow-sm">
                <h2 className="text-lg font-semibold">Email address</h2>
                <p className="mt-1 text-sm text-muted-foreground">Current email: {me.user.email}</p>

                {emailChangeState === 'sent' ? (
                    <div className="mt-3 flex items-center gap-2 rounded-md bg-info/10 px-3 py-2 text-sm text-info">
                        <span>Verification email sent. Check your inbox to confirm the change.</span>
                    </div>
                ) : (
                    <div className="mt-3 flex gap-3">
                        <Input
                            type="email"
                            placeholder="New email address"
                            value={newEmail}
                            onChange={(e) => setNewEmail(e.target.value)}
                            className="max-w-xs"
                        />
                        <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={handleEmailChange}
                            disabled={emailChangeState === 'pending' || !newEmail.trim()}
                        >
                            {emailChangeState === 'pending' ? 'Sending…' : 'Change email'}
                        </Button>
                    </div>
                )}
            </section>

            <section className="rounded-lg border border-border bg-card p-6 shadow-sm">
                <h2 className="text-lg font-semibold">Devices</h2>
                <p className="mt-1 text-sm text-muted-foreground">Sign out of all active sessions on all devices.</p>
                <Button
                    type="button"
                    variant="destructive"
                    size="sm"
                    className="mt-3"
                    onClick={handleRevokeAllSessions}
                >
                    Sign out of all devices
                </Button>
            </section>
        </div>
    );
}

const SettingsHeader = () => (
    <div>
        <h1 className="text-2xl font-semibold">Settings</h1>
        <p className="mt-1 text-sm text-muted-foreground">Manage your profile, notifications, and account.</p>
    </div>
);
