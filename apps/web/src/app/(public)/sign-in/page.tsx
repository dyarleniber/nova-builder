'use client';

import { useState } from 'react';
import { authClient } from '@/lib/auth/client';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Label } from '@/components/ui/Label';
import { toast } from 'sonner';

export default function SignInPage() {
    const [email, setEmail] = useState('');
    const [sent, setSent] = useState(false);
    const [loading, setLoading] = useState(false);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!email) return;

        setLoading(true);
        try {
            await authClient.signIn.magicLink({
                email,
                callbackURL: `${window.location.origin}/dashboard`
            });
            setSent(true);
        } catch {
            toast.error('Something went wrong. Please try again.');
        } finally {
            setLoading(false);
        }
    };

    if (sent) {
        return (
            <div className="flex min-h-screen items-center justify-center bg-background px-4">
                <div className="w-full max-w-sm text-center">
                    <div className="mb-6 text-5xl">✉️</div>
                    <h1 className="mb-2 text-2xl font-semibold">Check your inbox</h1>
                    <p className="mb-6 text-sm text-muted-foreground">
                        We sent a sign-in link to <strong>{email}</strong>
                    </p>
                    <Button
                        variant="outline"
                        onClick={() => {
                            setSent(false);
                            setLoading(false);
                        }}
                    >
                        Resend link
                    </Button>
                </div>
            </div>
        );
    }

    return (
        <div className="flex min-h-screen items-center justify-center bg-background px-4">
            <div className="w-full max-w-sm">
                <div className="mb-8 text-center">
                    <h1 className="text-2xl font-semibold">Sign in to Nova Builder</h1>
                    <p className="mt-2 text-sm text-muted-foreground">Enter your email to receive a sign-in link</p>
                </div>
                <form onSubmit={handleSubmit} className="space-y-4">
                    <div className="space-y-2">
                        <Label htmlFor="email">Email address</Label>
                        <Input
                            id="email"
                            type="email"
                            placeholder="you@example.com"
                            value={email}
                            onChange={(e) => setEmail((e.target as HTMLInputElement).value)}
                            required
                            autoFocus
                        />
                    </div>
                    <Button type="submit" className="w-full" disabled={loading}>
                        {loading ? 'Sending…' : 'Send magic link'}
                    </Button>
                </form>
            </div>
        </div>
    );
}
