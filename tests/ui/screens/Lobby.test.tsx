import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Lobby } from '@/ui/screens/Lobby';

describe('Lobby', () => {
  it('disables Host until a name is entered, enables after typing', async () => {
    const onHost = vi.fn();
    render(<Lobby onHost={onHost} onJoin={() => {}} />);
    const hostBtn = screen.getByRole('button', { name: /host a game/i });
    expect(hostBtn).toBeDisabled();
    await userEvent.type(screen.getByLabelText(/your name/i), 'Arthur');
    expect(hostBtn).not.toBeDisabled();
  });
});
