import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { QuestVote } from '@/ui/screens/QuestVote';

describe('QuestVote', () => {
  it('disables Fail button when canFail is false (good-aligned player)', () => {
    render(<QuestVote canFail={false} teamSize={2} votesCastCount={0} onVote={vi.fn()} />);
    expect(screen.getByRole('button', { name: /fail/i })).toBeDisabled();
    expect(screen.getByRole('button', { name: /success/i })).not.toBeDisabled();
  });

  it('enables both buttons when canFail is true (evil-aligned player)', () => {
    render(<QuestVote canFail={true} teamSize={2} votesCastCount={0} onVote={vi.fn()} />);
    expect(screen.getByRole('button', { name: /fail/i })).not.toBeDisabled();
  });
});
