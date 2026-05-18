import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import Step2Page from './page';

const mockPush = vi.fn();
vi.mock('next/navigation', () => ({
    useRouter: () => ({ push: mockPush })
}));

vi.mock('sonner', () => ({
    toast: { success: vi.fn(), error: vi.fn() }
}));

beforeEach(() => {
    process.env.NEXT_PUBLIC_API_BASE_URL = 'http://localhost:3001';
    global.fetch = vi.fn();
    vi.clearAllMocks();
});

describe('Step2Page', () => {
    it('renders the URL input form by default', () => {
        render(<Step2Page />);

        expect(screen.getByLabelText('Website URL')).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Analyze website' })).toBeInTheDocument();
    });

    it('shows the "Skip — fill in manually" link', () => {
        render(<Step2Page />);

        expect(screen.getByText('Skip — fill in manually')).toBeInTheDocument();
    });

    it('shows error when URL is empty and form is submitted', async () => {
        render(<Step2Page />);

        const submitButton = screen.getByRole('button', { name: 'Analyze website' });
        fireEvent.click(submitButton);

        expect(await screen.findByText('Please enter a URL.')).toBeInTheDocument();
    });

    it('adds https:// prefix when URL is missing protocol', async () => {
        (global.fetch as ReturnType<typeof vi.fn>)
            // getToken for ingest-website
            .mockResolvedValueOnce({ ok: true, json: async () => ({ token: 'test-token' }) })
            // ingest-website POST
            .mockResolvedValueOnce({ ok: true, json: async () => ({ jobId: 'job-123' }) })
            // getToken for poll
            .mockResolvedValueOnce({ ok: true, json: async () => ({ token: 'test-token' }) })
            // poll result — failed to stop polling immediately
            .mockResolvedValueOnce({
                ok: true,
                json: async () => ({ status: 'failed', failedReason: 'test error' })
            });

        render(<Step2Page />);

        const urlInput = screen.getByLabelText('Website URL');
        await userEvent.type(urlInput, 'example.com');

        fireEvent.click(screen.getByRole('button', { name: 'Analyze website' }));

        await waitFor(() => {
            const calls = (global.fetch as ReturnType<typeof vi.fn>).mock.calls;
            const ingestCall = calls.find(
                (args: unknown[]) =>
                    typeof args[0] === 'string' &&
                    args[0].includes('/onboarding/ingest-website') &&
                    !args[0].includes('job-123')
            );
            expect(ingestCall).toBeDefined();
            const init = (ingestCall as unknown[])[1] as { body: string };
            const body = JSON.parse(init.body);
            expect(body.url).toBe('https://example.com');
        });
    });

    it('shows loading state when ingestion starts', async () => {
        // Use a promise that never resolves for the ingest POST so we stay in loading phase
        let resolveIngest!: (value: unknown) => void;
        const pendingIngest = new Promise((resolve) => {
            resolveIngest = resolve;
        });

        (global.fetch as ReturnType<typeof vi.fn>)
            // getToken
            .mockResolvedValueOnce({ ok: true, json: async () => ({ token: 'test-token' }) })
            // ingest-website POST — keep pending
            .mockReturnValueOnce(pendingIngest);

        render(<Step2Page />);

        const urlInput = screen.getByLabelText('Website URL');
        await userEvent.type(urlInput, 'https://example.com');

        fireEvent.click(screen.getByRole('button', { name: 'Analyze website' }));

        // After the token fetch resolves and ingest is in-flight the phase flips to loading
        await waitFor(() => {
            expect(screen.getByText('Analyzing your website')).toBeInTheDocument();
        });

        // Clean up the pending promise to avoid open handles
        resolveIngest({ ok: true, json: async () => ({ jobId: 'job-pending' }) });
    });
});
