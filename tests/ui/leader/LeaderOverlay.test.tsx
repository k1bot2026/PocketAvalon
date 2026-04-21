import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { LeaderOverlay } from '@/ui/leader/LeaderOverlay';
import type { Player } from '@/engine/types';

const mkPlayer = (id: string, overrides: Partial<Player> = {}): Player => ({
  id,
  name: id.toUpperCase(),
  avatarColor: '#aaa',
  role: 'loyal-servant',
  allegiance: 'good',
  disconnected: false,
  sittingOut: false,
  ...overrides,
});

describe('LeaderOverlay — kick section', () => {
  it('does not render the kick section when there are no kickables', async () => {
    render(
      <LeaderOverlay
        isLeader={true}
        phase="TEAM_PROPOSAL"
        paused={false}
        kickables={[]}
        onKickPlayer={vi.fn()}
      />,
    );
    await userEvent.click(screen.getByRole('button', { name: /leader actions/i }));
    expect(screen.queryByText(/Verlaten spelers uit spel halen/i)).not.toBeInTheDocument();
  });

  it('does not render when user is not the leader', () => {
    const { container } = render(
      <LeaderOverlay
        isLeader={false}
        phase="TEAM_PROPOSAL"
        paused={false}
        kickables={[mkPlayer('b', { disconnected: true })]}
        onKickPlayer={vi.fn()}
      />,
    );
    expect(container.firstChild).toBeNull();
  });

  it('renders a kick button per disconnected non-leader and invokes callback with targetId', async () => {
    const onKickPlayer = vi.fn();
    const kickables = [
      mkPlayer('b', { name: 'Bob', disconnected: true }),
      mkPlayer('c', { name: 'Cara', disconnected: true }),
    ];

    render(
      <LeaderOverlay
        isLeader={true}
        phase="TEAM_PROPOSAL"
        paused={false}
        kickables={kickables}
        onKickPlayer={onKickPlayer}
      />,
    );

    await userEvent.click(screen.getByRole('button', { name: /leader actions/i }));
    expect(screen.getByText(/Verlaten spelers uit spel halen/i)).toBeInTheDocument();

    const kickBob = screen.getByRole('button', { name: /kick bob/i });
    const kickCara = screen.getByRole('button', { name: /kick cara/i });
    expect(kickBob).toBeInTheDocument();
    expect(kickCara).toBeInTheDocument();

    await userEvent.click(kickBob);
    expect(onKickPlayer).toHaveBeenCalledWith('b');
  });
});
