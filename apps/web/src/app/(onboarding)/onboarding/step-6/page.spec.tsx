import { render, screen, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import Step6Page from './page';

const mockPush = vi.fn();
vi.mock('next/navigation', () => ({
    useRouter: () => ({ push: mockPush })
}));

// Silence sonner toasts in tests
vi.mock('sonner', () => ({
    toast: { success: vi.fn(), error: vi.fn() }
}));

function setupFetchMocks() {
    (global.fetch as ReturnType<typeof vi.fn>)
        .mockResolvedValueOnce({ ok: true, json: async () => ({ token: 'test-token' }) })
        .mockResolvedValueOnce({ ok: true, json: async () => ({}) })
        .mockResolvedValueOnce({ ok: true, json: async () => ({}) });
}

beforeEach(() => {
    process.env.NEXT_PUBLIC_API_BASE_URL = 'http://localhost:3001';
    global.fetch = vi.fn();
    vi.clearAllMocks();
});

describe('Step6Page', () => {
    it('renders both chip input sections', () => {
        render(<Step6Page />);

        expect(screen.getByText('Always use')).toBeInTheDocument();
        expect(screen.getByText('Avoid')).toBeInTheDocument();
    });

    it('adds a tag to the alwaysUse list when user types and clicks Add', async () => {
        render(<Step6Page />);

        const inputs = screen.getAllByPlaceholderText('Type and press Enter');
        const alwaysUseInput = inputs[0];
        const addButtons = screen.getAllByRole('button', { name: 'Add' });

        await userEvent.type(alwaysUseInput, 'friendly');
        fireEvent.click(addButtons[0]);

        expect(screen.getByText('friendly')).toBeInTheDocument();
    });

    it('adds a tag when Enter key is pressed', async () => {
        render(<Step6Page />);

        const inputs = screen.getAllByPlaceholderText('Type and press Enter');
        const alwaysUseInput = inputs[0];

        await userEvent.type(alwaysUseInput, 'professional');
        fireEvent.keyDown(alwaysUseInput, { key: 'Enter', code: 'Enter' });

        expect(screen.getByText('professional')).toBeInTheDocument();
    });

    it('does not add a duplicate tag', async () => {
        render(<Step6Page />);

        const inputs = screen.getAllByPlaceholderText('Type and press Enter');
        const alwaysUseInput = inputs[0];
        const addButtons = screen.getAllByRole('button', { name: 'Add' });

        await userEvent.type(alwaysUseInput, 'friendly');
        fireEvent.click(addButtons[0]);

        // Input should have been cleared; type the same tag again
        await userEvent.type(alwaysUseInput, 'friendly');
        fireEvent.click(addButtons[0]);

        const chips = screen.getAllByText('friendly');
        expect(chips).toHaveLength(1);
    });

    it('removes a tag when the × button is clicked', async () => {
        render(<Step6Page />);

        const inputs = screen.getAllByPlaceholderText('Type and press Enter');
        const alwaysUseInput = inputs[0];
        const addButtons = screen.getAllByRole('button', { name: 'Add' });

        await userEvent.type(alwaysUseInput, 'friendly');
        fireEvent.click(addButtons[0]);

        expect(screen.getByText('friendly')).toBeInTheDocument();

        const removeButton = screen.getByRole('button', { name: 'Remove friendly' });
        fireEvent.click(removeButton);

        expect(screen.queryByText('friendly')).not.toBeInTheDocument();
    });

    it('does not add an empty tag', async () => {
        render(<Step6Page />);

        const addButtons = screen.getAllByRole('button', { name: 'Add' });
        fireEvent.click(addButtons[0]);

        // No chip spans should exist — verify by checking nothing with aria-label "Remove ..." exists
        expect(screen.queryByRole('button', { name: /^Remove / })).not.toBeInTheDocument();
    });

    it('saves and navigates when Save & Continue is clicked', async () => {
        setupFetchMocks();
        render(<Step6Page />);

        const saveButton = screen.getByRole('button', { name: 'Save & Continue' });
        fireEvent.click(saveButton);

        // Wait for async navigation
        await vi.waitFor(() => {
            expect(mockPush).toHaveBeenCalledWith('/onboarding/step-7');
        });
    });
});
