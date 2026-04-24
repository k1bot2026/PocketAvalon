import { render, screen, fireEvent, act } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { PlayedPlotCardReveal } from '@/ui/cards/PlayedPlotCardReveal';

describe('PlayedPlotCardReveal', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it('renders the player name and card id', () => {
    render(<PlayedPlotCardReveal cardId="show-your-strength" playerName="Alice" onDismiss={vi.fn()} />);
    expect(screen.getByText(/Alice/)).toBeInTheDocument();
    expect(screen.getByText(/show-your-strength/i)).toBeInTheDocument();
  });

  it('auto-dismisses after 1500ms', () => {
    const onDismiss = vi.fn();
    render(<PlayedPlotCardReveal cardId="show-your-strength" playerName="Alice" onDismiss={onDismiss} />);
    expect(onDismiss).not.toHaveBeenCalled();
    act(() => { vi.advanceTimersByTime(1500); });
    expect(onDismiss).toHaveBeenCalledTimes(1);
  });

  it('does not dismiss before 1500ms', () => {
    const onDismiss = vi.fn();
    render(<PlayedPlotCardReveal cardId="show-your-strength" playerName="Alice" onDismiss={onDismiss} />);
    act(() => { vi.advanceTimersByTime(1499); });
    expect(onDismiss).not.toHaveBeenCalled();
  });

  it('tap-to-skip fires onDismiss immediately', () => {
    const onDismiss = vi.fn();
    render(<PlayedPlotCardReveal cardId="show-your-strength" playerName="Alice" onDismiss={onDismiss} />);
    fireEvent.click(screen.getByRole('button', { name: /tap to skip/i }));
    expect(onDismiss).toHaveBeenCalledTimes(1);
  });

  it('does not fire onDismiss twice if tapped then timer fires', () => {
    const onDismiss = vi.fn();
    render(<PlayedPlotCardReveal cardId="show-your-strength" playerName="Alice" onDismiss={onDismiss} />);
    fireEvent.click(screen.getByRole('button', { name: /tap to skip/i }));
    act(() => { vi.advanceTimersByTime(1500); });
    expect(onDismiss).toHaveBeenCalledTimes(1);
  });

  it('renders a full-screen overlay', () => {
    const { container } = render(<PlayedPlotCardReveal cardId="show-your-strength" playerName="Alice" onDismiss={vi.fn()} />);
    expect(container.querySelector('.pa-plot-reveal-overlay')).toBeInTheDocument();
  });
});
