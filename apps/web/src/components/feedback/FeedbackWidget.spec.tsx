import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { FeedbackWidget } from './FeedbackWidget';

vi.mock('@/lib/api/feedback', () => ({
    submitFeedback: vi.fn()
}));

import { submitFeedback } from '@/lib/api/feedback';

const mockSubmitFeedback = vi.mocked(submitFeedback);

const renderWithQuery = (ui: React.ReactElement) => {
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    return render(<QueryClientProvider client={queryClient}>{ui}</QueryClientProvider>);
};

describe('FeedbackWidget', () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    it('renders a feedback button', () => {
        renderWithQuery(<FeedbackWidget />);
        expect(screen.getByRole('button', { name: /feedback/i })).toBeInTheDocument();
    });

    it('opens the form when the button is clicked', async () => {
        const user = userEvent.setup();
        renderWithQuery(<FeedbackWidget />);

        await user.click(screen.getByRole('button', { name: /feedback/i }));
        expect(screen.getByText('Share your feedback')).toBeInTheDocument();
        expect(screen.getByRole('radiogroup', { name: /rating/i })).toBeInTheDocument();
    });

    it('closes the form when the close button is clicked', async () => {
        const user = userEvent.setup();
        renderWithQuery(<FeedbackWidget />);

        await user.click(screen.getByRole('button', { name: /feedback/i }));
        expect(screen.getByText('Share your feedback')).toBeInTheDocument();

        await user.click(screen.getByRole('button', { name: /close feedback/i }));
        expect(screen.queryByText('Share your feedback')).not.toBeInTheDocument();
    });

    it('calls submitFeedback with rating and text on submit', async () => {
        const user = userEvent.setup();
        mockSubmitFeedback.mockResolvedValue({
            id: 'f1',
            userId: 'u1',
            workspaceId: 'ws1',
            rating: 4,
            text: 'Great tool',
            route: '/',
            createdAt: new Date()
        });
        renderWithQuery(<FeedbackWidget />);

        await user.click(screen.getByRole('button', { name: /feedback/i }));
        await user.click(screen.getByRole('radio', { name: /4 out of 5/i }));
        await user.type(screen.getByLabelText(/tell us more/i), 'Great tool');
        await user.click(screen.getByRole('button', { name: /submit/i }));

        await waitFor(() => {
            expect(mockSubmitFeedback).toHaveBeenCalledWith(
                expect.objectContaining({ rating: 4, text: 'Great tool' }),
                expect.anything()
            );
        });
    });

    it('shows success message after submission', async () => {
        const user = userEvent.setup();
        mockSubmitFeedback.mockResolvedValue({
            id: 'f1',
            userId: 'u1',
            workspaceId: 'ws1',
            rating: 5,
            text: null,
            route: null,
            createdAt: new Date()
        });
        renderWithQuery(<FeedbackWidget />);

        await user.click(screen.getByRole('button', { name: /feedback/i }));
        await user.click(screen.getByRole('radio', { name: /5 out of 5/i }));
        await user.click(screen.getByRole('button', { name: /submit/i }));

        await waitFor(() => {
            expect(screen.getByText('Thanks for your feedback.')).toBeInTheDocument();
        });
    });
});
