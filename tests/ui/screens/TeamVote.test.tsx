import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { TeamVote } from '@/ui/screens/TeamVote';

const players = [
  { id: 'p1', name: 'Alice', avatarColor: '#a00' },
  { id: 'p2', name: 'Bob', avatarColor: '#0a0' },
  { id: 'p3', name: 'Cara', avatarColor: '#00a' },
];

describe('TeamVote', () => {
  it('locks vote after one tap and shows waiting state', async () => {
    const onVote = vi.fn();
    render(<TeamVote
      proposedTeam={['p1', 'p2']}
      players={players}
      totalVoters={3}
      votesCastCount={1}
      onVote={onVote}
    />);
    await userEvent.click(screen.getByRole('button', { name: /approve/i }));
    expect(onVote).toHaveBeenCalledWith('approve');
    expect(screen.getByText(/you voted: approve/i)).toBeInTheDocument();
    expect(screen.getByText(/1\/3 votes in/i)).toBeInTheDocument();
  });
});
