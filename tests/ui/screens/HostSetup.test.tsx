import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { HostSetup } from '@/ui/screens/HostSetup';

describe('HostSetup', () => {
  it('flipping Percival on without Merlin warns and disables Start', async () => {
    render(<HostSetup onStart={vi.fn()} />);
    // Role checkboxes in order: merlin, percival, assassin, morgana, mordred, oberon
    const checks = screen.getAllByRole('checkbox');
    const [merlin, percival] = checks;
    await userEvent.click(merlin!);    // turn Merlin OFF (default is on)
    await userEvent.click(percival!);  // turn Percival ON
    expect(screen.getByRole('alert').textContent).toMatch(/percival/i);
    expect(screen.getByRole('button', { name: /start game/i })).toBeDisabled();
  });
});
