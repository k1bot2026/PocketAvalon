import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, act } from '@testing-library/react';
import { DisconnectBanner } from '@/ui/primitives/DisconnectBanner';

describe('DisconnectBanner', () => {
  beforeEach(() => { vi.useFakeTimers(); });
  afterEach(() => { vi.useRealTimers(); });

  it('renders nothing when no one is disconnected', () => {
    const { container } = render(<DisconnectBanner disconnectedNames={[]} />);
    expect(container.firstChild).toBeNull();
  });

  it('shows single player name in English', () => {
    render(<DisconnectBanner disconnectedNames={['Alice']} />);
    expect(screen.getByText(/alice/i)).toBeInTheDocument();
    expect(screen.getByText(/reconnecting/i)).toBeInTheDocument();
  });

  it('shows player count for multiple disconnected', () => {
    render(<DisconnectBanner disconnectedNames={['Alice', 'Bob']} />);
    expect(screen.getByText(/2 players/i)).toBeInTheDocument();
  });

  it('shows initial countdown of 30s', () => {
    render(<DisconnectBanner disconnectedNames={['Alice']} />);
    expect(screen.getByText(/30s/)).toBeInTheDocument();
  });

  it('counts down after 5 seconds', () => {
    render(<DisconnectBanner disconnectedNames={['Alice']} />);
    act(() => { vi.advanceTimersByTime(5000); });
    expect(screen.getByText(/25s/)).toBeInTheDocument();
  });

  it('resets countdown when a new player disconnects', () => {
    const { rerender } = render(<DisconnectBanner disconnectedNames={['Alice']} />);
    act(() => { vi.advanceTimersByTime(10000); });
    expect(screen.getByText(/20s/)).toBeInTheDocument();
    rerender(<DisconnectBanner disconnectedNames={['Alice', 'Bob']} />);
    act(() => { vi.advanceTimersByTime(0); });
    expect(screen.getByText(/30s/)).toBeInTheDocument();
  });

  it('has role=status for screen reader announcement', () => {
    render(<DisconnectBanner disconnectedNames={['Alice']} />);
    expect(screen.getByRole('status')).toBeInTheDocument();
  });
});
