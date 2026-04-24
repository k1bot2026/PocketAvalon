import { render, screen, act } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { PlayedPlotToast } from '@/ui/primitives/PlayedPlotToast';

describe('PlayedPlotToast', () => {
  beforeEach(() => { vi.useFakeTimers(); });
  afterEach(() => { vi.useRealTimers(); });

  it('renders player name and card title', () => {
    render(<PlayedPlotToast playerName="Alice" cardTitle="Restore Your Honor" onDismiss={vi.fn()} />);
    expect(screen.getByText(/Alice/)).toBeInTheDocument();
    expect(screen.getByText(/Restore Your Honor/)).toBeInTheDocument();
  });

  it('auto-dismisses after 3000ms', () => {
    const onDismiss = vi.fn();
    render(<PlayedPlotToast playerName="Alice" cardTitle="Restore Your Honor" onDismiss={onDismiss} />);
    act(() => { vi.advanceTimersByTime(3000); });
    expect(onDismiss).toHaveBeenCalledTimes(1);
  });

  it('does not dismiss before 3000ms', () => {
    const onDismiss = vi.fn();
    render(<PlayedPlotToast playerName="Alice" cardTitle="Restore Your Honor" onDismiss={onDismiss} />);
    act(() => { vi.advanceTimersByTime(2999); });
    expect(onDismiss).not.toHaveBeenCalled();
  });

  it('only fires onDismiss once even if timer fires multiple times', () => {
    const onDismiss = vi.fn();
    render(<PlayedPlotToast playerName="Alice" cardTitle="Restore Your Honor" onDismiss={onDismiss} />);
    act(() => { vi.advanceTimersByTime(6000); });
    expect(onDismiss).toHaveBeenCalledTimes(1);
  });

  it('has bottom-sheet positioning class', () => {
    const { container } = render(<PlayedPlotToast playerName="Alice" cardTitle="Restore Your Honor" onDismiss={vi.fn()} />);
    expect(container.querySelector('.pa-plot-toast')).toBeInTheDocument();
  });
});
