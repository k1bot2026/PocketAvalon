import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, act, fireEvent } from '@testing-library/react';
import { DisconnectBanner } from '@/ui/primitives/DisconnectBanner';
import type { Player } from '@/engine/types';

const makePlayer = (id: string, name: string, disconnected = true): Player => ({
  id, name, avatarColor: '#f00', role: 'loyal-servant', allegiance: 'good',
  disconnected, sittingOut: false,
});

describe('DisconnectBanner — core', () => {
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

describe('DisconnectBanner — host kick', () => {
  beforeEach(() => { vi.useFakeTimers(); });
  afterEach(() => { vi.useRealTimers(); });

  it('shows Kick button for each kickable player when host', () => {
    const kickable = [makePlayer('p1', 'Alice')];
    render(<DisconnectBanner disconnectedNames={['Alice']} kickablePlayers={kickable} onKick={vi.fn()} />);
    expect(screen.getByRole('button', { name: /kick alice/i })).toBeInTheDocument();
  });

  it('does not show Kick button when kickablePlayers not provided', () => {
    render(<DisconnectBanner disconnectedNames={['Alice']} />);
    expect(screen.queryByRole('button', { name: /kick/i })).not.toBeInTheDocument();
  });

  it('calls onKick with player id when Kick button clicked', () => {
    const onKick = vi.fn();
    const kickable = [makePlayer('p1', 'Alice')];
    render(<DisconnectBanner disconnectedNames={['Alice']} kickablePlayers={kickable} onKick={onKick} />);
    fireEvent.click(screen.getByRole('button', { name: /kick alice/i }));
    expect(onKick).toHaveBeenCalledWith('p1');
  });
});

describe('DisconnectBanner — reconnect flash', () => {
  beforeEach(() => { vi.useFakeTimers(); });
  afterEach(() => { vi.useRealTimers(); });

  it('shows reconnect flash when a player drops off the disconnected list', () => {
    const { rerender } = render(<DisconnectBanner disconnectedNames={['Alice']} />);
    rerender(<DisconnectBanner disconnectedNames={[]} />);
    expect(screen.getByText(/alice.*reconnected/i)).toBeInTheDocument();
  });

  it('reconnect flash disappears after 2 seconds', () => {
    const { rerender } = render(<DisconnectBanner disconnectedNames={['Alice']} />);
    rerender(<DisconnectBanner disconnectedNames={[]} />);
    act(() => { vi.advanceTimersByTime(2000); });
    expect(screen.queryByText(/reconnected/i)).not.toBeInTheDocument();
  });
});
