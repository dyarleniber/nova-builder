import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import Step4Page from './page';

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

describe('Step4Page', () => {
    it('renders required fields', () => {
        render(<Step4Page />);

        expect(screen.getByLabelText(/Business Name/)).toBeInTheDocument();
        expect(screen.getByText(/Brand Tone/)).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Continue' })).toBeInTheDocument();
    });

    it('shows inline validation errors and does not call fetch when required fields are empty', async () => {
        render(<Step4Page />);

        fireEvent.click(screen.getByRole('button', { name: 'Continue' }));

        expect(await screen.findByText('Business name is required')).toBeInTheDocument();
        expect(await screen.findByText('Select at least one tone')).toBeInTheDocument();
        expect(global.fetch).not.toHaveBeenCalled();
    });

    it('shows error only for business name when tone is selected but name is missing', async () => {
        render(<Step4Page />);

        fireEvent.click(screen.getByRole('button', { name: 'Professional' }));
        fireEvent.click(screen.getByRole('button', { name: 'Continue' }));

        expect(await screen.findByText('Business name is required')).toBeInTheDocument();
        expect(screen.queryByText('Select at least one tone')).not.toBeInTheDocument();
        expect(global.fetch).not.toHaveBeenCalled();
    });
});
