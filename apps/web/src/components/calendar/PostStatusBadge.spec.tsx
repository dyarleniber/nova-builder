import { render, screen } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import { PostStatusBadge } from './PostStatusBadge';

describe('PostStatusBadge', () => {
    it('renders the correct label for needs_approval', () => {
        render(<PostStatusBadge status="needs_approval" />);
        expect(screen.getByText('Needs approval')).toBeInTheDocument();
    });

    it('renders the correct label for approved', () => {
        render(<PostStatusBadge status="approved" />);
        expect(screen.getByText('Approved')).toBeInTheDocument();
    });

    it('renders the correct label for draft', () => {
        render(<PostStatusBadge status="draft" />);
        expect(screen.getByText('Draft')).toBeInTheDocument();
    });

    it('renders the correct label for published', () => {
        render(<PostStatusBadge status="published" />);
        expect(screen.getByText('Published')).toBeInTheDocument();
    });

    it('renders the correct label for failed', () => {
        render(<PostStatusBadge status="failed" />);
        expect(screen.getByText('Failed')).toBeInTheDocument();
    });

    it('renders the correct label for scheduled', () => {
        render(<PostStatusBadge status="scheduled" />);
        expect(screen.getByText('Scheduled')).toBeInTheDocument();
    });
});
