import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { PlotCard } from '@/ui/cards/PlotCard';

describe('PlotCard', () => {
  const card = { id: 'ambush', title: 'Ambush', rules: 'Peek at one quest vote.' };

  it('shows card title when face up', () => {
    render(<PlotCard card={card} faceUp />);
    expect(screen.getByText('Ambush')).toBeInTheDocument();
  });

  it('shows rule text when face up', () => {
    render(<PlotCard card={card} faceUp />);
    expect(screen.getByText('Peek at one quest vote.')).toBeInTheDocument();
  });

  it('hides title on face-down (front aria-hidden)', () => {
    const { container } = render(<PlotCard card={card} faceUp={false} />);
    const front = container.querySelector('.pa-card-face--front');
    expect(front).toHaveAttribute('aria-hidden', 'true');
  });

  it('shows play button when playable', () => {
    render(<PlotCard card={card} faceUp playable onPlay={vi.fn()} />);
    expect(screen.getByRole('button', { name: /play/i })).toBeInTheDocument();
  });

  it('calls onPlay when play button clicked', async () => {
    const onPlay = vi.fn();
    render(<PlotCard card={card} faceUp playable onPlay={onPlay} />);
    await userEvent.click(screen.getByRole('button', { name: /play/i }));
    expect(onPlay).toHaveBeenCalledTimes(1);
  });

  it('does not show play button when not playable', () => {
    render(<PlotCard card={card} faceUp playable={false} />);
    expect(screen.queryByRole('button', { name: /play/i })).not.toBeInTheDocument();
  });
});
