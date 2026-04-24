import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import { Recruitment } from '@/ui/screens/Recruitment';
import type { Player } from '@/engine/types';

const assassin: Player = {
  id: 'a1', name: 'Vesper', avatarColor: '#c00', role: 'assassin', allegiance: 'evil',
  disconnected: false, sittingOut: false,
};

const targets: Player[] = [
  { id: 'p1', name: 'Galahad', avatarColor: '#00c', role: 'loyal-servant', allegiance: 'good', disconnected: false, sittingOut: false },
  { id: 'p2', name: 'Kay', avatarColor: '#0c0', role: 'untrustworthy-servant', allegiance: 'good', disconnected: false, sittingOut: false },
  { id: 'p3', name: 'Gawain', avatarColor: '#cc0', role: 'merlin', allegiance: 'good', disconnected: false, sittingOut: false },
];

describe('Recruitment — splash step', () => {
  it('shows splash image when splashVisible is true', () => {
    render(<Recruitment assassin={assassin} eligibleTargets={targets} isAssassin={false} onGuess={vi.fn()} splashVisible onDismissSplash={vi.fn()} />);
    expect(screen.getByRole('img', { name: /recruitment/i })).toBeInTheDocument();
  });

  it('calls onDismissSplash when splash is tapped', () => {
    const onDismissSplash = vi.fn();
    render(<Recruitment assassin={assassin} eligibleTargets={targets} isAssassin={false} onGuess={vi.fn()} splashVisible onDismissSplash={onDismissSplash} />);
    fireEvent.click(screen.getByRole('img', { name: /recruitment/i }));
    expect(onDismissSplash).toHaveBeenCalled();
  });
});

describe('Recruitment — guess step (assassin)', () => {
  it('shows all eligible targets when isAssassin', () => {
    render(<Recruitment assassin={assassin} eligibleTargets={targets} isAssassin onGuess={vi.fn()} splashVisible={false} onDismissSplash={vi.fn()} />);
    expect(screen.getByText('Galahad')).toBeInTheDocument();
    expect(screen.getByText('Kay')).toBeInTheDocument();
    expect(screen.getByText('Gawain')).toBeInTheDocument();
  });

  it('calls onGuess with targetId when a target is selected and confirmed', () => {
    const onGuess = vi.fn();
    render(<Recruitment assassin={assassin} eligibleTargets={targets} isAssassin onGuess={onGuess} splashVisible={false} onDismissSplash={vi.fn()} />);
    fireEvent.click(screen.getByText('Kay'));
    fireEvent.click(screen.getByRole('button', { name: /guess/i }));
    expect(onGuess).toHaveBeenCalledWith('p2');
  });

  it('disables Guess button until a target is selected', () => {
    render(<Recruitment assassin={assassin} eligibleTargets={targets} isAssassin onGuess={vi.fn()} splashVisible={false} onDismissSplash={vi.fn()} />);
    expect(screen.getByRole('button', { name: /guess/i })).toBeDisabled();
  });
});

describe('Recruitment — waiting state (non-assassin)', () => {
  it('shows waiting message when not the assassin', () => {
    render(<Recruitment assassin={assassin} eligibleTargets={targets} isAssassin={false} onGuess={vi.fn()} splashVisible={false} onDismissSplash={vi.fn()} />);
    expect(screen.getByText(/assassin is choosing/i)).toBeInTheDocument();
  });

  it('does not show the player grid for non-assassin', () => {
    render(<Recruitment assassin={assassin} eligibleTargets={targets} isAssassin={false} onGuess={vi.fn()} splashVisible={false} onDismissSplash={vi.fn()} />);
    expect(screen.queryByText('Galahad')).not.toBeInTheDocument();
  });
});
