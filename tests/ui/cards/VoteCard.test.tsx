import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { VoteCard } from '@/ui/cards/VoteCard';

describe('VoteCard', () => {
  it('renders approve variant with accessible role', () => {
    render(<VoteCard variant="approve" onSelect={vi.fn()} />);
    expect(screen.getByRole('button', { name: /approve/i })).toBeInTheDocument();
  });

  it('renders reject variant with accessible role', () => {
    render(<VoteCard variant="reject" onSelect={vi.fn()} />);
    expect(screen.getByRole('button', { name: /reject/i })).toBeInTheDocument();
  });

  it('renders success variant with accessible role', () => {
    render(<VoteCard variant="success" onSelect={vi.fn()} />);
    expect(screen.getByRole('button', { name: /success/i })).toBeInTheDocument();
  });

  it('renders fail variant with accessible role', () => {
    render(<VoteCard variant="fail" onSelect={vi.fn()} />);
    expect(screen.getByRole('button', { name: /fail/i })).toBeInTheDocument();
  });

  it('calls onSelect when tapped', async () => {
    const onSelect = vi.fn();
    render(<VoteCard variant="approve" onSelect={onSelect} />);
    await userEvent.click(screen.getByRole('button', { name: /approve/i }));
    expect(onSelect).toHaveBeenCalledTimes(1);
  });

  it('is disabled when disabled prop is true', () => {
    render(<VoteCard variant="fail" disabled onSelect={vi.fn()} />);
    expect(screen.getByRole('button', { name: /fail/i })).toBeDisabled();
  });

  it('does not call onSelect when disabled', async () => {
    const onSelect = vi.fn();
    render(<VoteCard variant="fail" disabled onSelect={onSelect} />);
    await userEvent.click(screen.getByRole('button', { name: /fail/i }));
    expect(onSelect).not.toHaveBeenCalled();
  });

  it('shows selected state when state is selected', () => {
    render(<VoteCard variant="approve" state="selected" onSelect={vi.fn()} />);
    expect(screen.getByRole('button', { name: /approve/i })).toHaveAttribute('data-state', 'selected');
  });

  it('contains an inline SVG element', () => {
    const { container } = render(<VoteCard variant="approve" onSelect={vi.fn()} />);
    expect(container.querySelector('svg')).toBeInTheDocument();
  });
});
