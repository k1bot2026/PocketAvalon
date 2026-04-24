import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import { LoyaltyRevealToggle } from '@/ui/role/LoyaltyRevealToggle';

describe('LoyaltyRevealToggle', () => {
  it('renders two buttons: Show true and Show false', () => {
    render(<LoyaltyRevealToggle onReveal={vi.fn()} />);
    expect(screen.getByRole('button', { name: /show true/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /show false/i })).toBeInTheDocument();
  });

  it('calls onReveal with "good" when Show true is clicked', () => {
    const onReveal = vi.fn();
    render(<LoyaltyRevealToggle onReveal={onReveal} />);
    fireEvent.click(screen.getByRole('button', { name: /show true/i }));
    expect(onReveal).toHaveBeenCalledWith('good');
  });

  it('calls onReveal with "evil" when Show false is clicked', () => {
    const onReveal = vi.fn();
    render(<LoyaltyRevealToggle onReveal={onReveal} />);
    fireEvent.click(screen.getByRole('button', { name: /show false/i }));
    expect(onReveal).toHaveBeenCalledWith('evil');
  });

  it('disables both buttons after a selection is made', () => {
    render(<LoyaltyRevealToggle onReveal={vi.fn()} />);
    fireEvent.click(screen.getByRole('button', { name: /show true/i }));
    expect(screen.getByRole('button', { name: /show true/i })).toBeDisabled();
    expect(screen.getByRole('button', { name: /show false/i })).toBeDisabled();
  });

  it('marks the selected button with data-selected', () => {
    render(<LoyaltyRevealToggle onReveal={vi.fn()} />);
    fireEvent.click(screen.getByRole('button', { name: /show false/i }));
    expect(screen.getByRole('button', { name: /show false/i })).toHaveAttribute('data-selected', 'true');
    expect(screen.getByRole('button', { name: /show true/i })).not.toHaveAttribute('data-selected', 'true');
  });

  it('does not fire onReveal a second time if clicked again after locked', () => {
    const onReveal = vi.fn();
    render(<LoyaltyRevealToggle onReveal={onReveal} />);
    fireEvent.click(screen.getByRole('button', { name: /show true/i }));
    fireEvent.click(screen.getByRole('button', { name: /show true/i }));
    expect(onReveal).toHaveBeenCalledTimes(1);
  });

  it('renders a descriptive heading', () => {
    render(<LoyaltyRevealToggle onReveal={vi.fn()} />);
    expect(screen.getByText(/reveal your loyalty/i)).toBeInTheDocument();
  });
});
