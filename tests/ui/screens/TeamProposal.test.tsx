import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { TeamProposal } from '@/ui/screens/TeamProposal';

const players = [
  { id: 'p1', name: 'Alice', avatarColor: '#a00' },
  { id: 'p2', name: 'Bob', avatarColor: '#0a0' },
  { id: 'p3', name: 'Cara', avatarColor: '#00a' },
  { id: 'p4', name: 'Dan', avatarColor: '#aa0' },
];

describe('TeamProposal', () => {
  it('selecting a 3rd player with N=2 deselects the oldest', async () => {
    const onPropose = vi.fn();
    render(<TeamProposal
      players={players}
      requiredSize={2}
      isLeader
      leaderName="Alice"
      onPropose={onPropose}
      onConfirm={() => {}}
    />);
    await userEvent.click(screen.getByRole('button', { name: /alice/i }));
    await userEvent.click(screen.getByRole('button', { name: /bob/i }));
    await userEvent.click(screen.getByRole('button', { name: /cara/i }));
    // last onPropose call should have [Bob, Cara] — Alice was the oldest
    const lastCall = onPropose.mock.calls.at(-1)?.[0];
    expect(lastCall).toEqual(['p2', 'p3']);
  });
});
