import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import { PlotHand } from '@/ui/cards/PlotHand';
import type { PlotCardDef } from '@/ui/cards/PlotCard';

const CARDS: PlotCardDef[] = [
  { id: 'c1', title: 'Show Your Strength', rules: 'Reveal allegiance.' },
  { id: 'c2', title: 'Are You The One?', rules: 'Challenge a player.' },
];

describe('PlotHand', () => {
  it('renders a collapsed pill with card count when closed', () => {
    render(<PlotHand cards={CARDS} />);
    expect(screen.getByTestId('plot-hand-pill')).toBeInTheDocument();
    expect(screen.getByTestId('plot-hand-count')).toHaveTextContent('2');
  });

  it('does not show card titles when collapsed', () => {
    render(<PlotHand cards={CARDS} />);
    expect(screen.queryByText('Show Your Strength')).not.toBeInTheDocument();
  });

  it('expands to show cards when pill is tapped', () => {
    render(<PlotHand cards={CARDS} />);
    fireEvent.click(screen.getByTestId('plot-hand-pill'));
    expect(screen.getByText('Show Your Strength')).toBeInTheDocument();
    expect(screen.getByText('Are You The One?')).toBeInTheDocument();
  });

  it('collapses again when pill is tapped a second time', () => {
    render(<PlotHand cards={CARDS} />);
    fireEvent.click(screen.getByTestId('plot-hand-pill'));
    fireEvent.click(screen.getByTestId('plot-hand-pill'));
    expect(screen.queryByText('Show Your Strength')).not.toBeInTheDocument();
  });

  it('renders no cards when hand is empty', () => {
    render(<PlotHand cards={[]} />);
    expect(screen.getByTestId('plot-hand-count')).toHaveTextContent('0');
  });

  it('calls onPlay with card id when a card is played', () => {
    const onPlay = vi.fn();
    render(<PlotHand cards={CARDS} onPlay={onPlay} />);
    fireEvent.click(screen.getByTestId('plot-hand-pill'));
    fireEvent.click(screen.getByRole('button', { name: /play show your strength/i }));
    expect(onPlay).toHaveBeenCalledWith('c1');
  });
});
