import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { RoleReveal } from '@/ui/screens/RoleReveal';

describe('RoleReveal', () => {
  it('shows Merlin name and visibility blurb after tap-to-reveal', async () => {
    render(<RoleReveal role="merlin" playerName="Arthur" onConfirm={vi.fn()} />);
    await userEvent.click(screen.getByRole('button', { name: /reveal/i }));
    expect(screen.getByText(/^Merlin$/)).toBeInTheDocument();
    expect(screen.getByText(/all evil except Mordred/i)).toBeInTheDocument();
  });

  it('confirm fires onConfirm', async () => {
    const onConfirm = vi.fn();
    render(<RoleReveal role="merlin" playerName="Arthur" onConfirm={onConfirm} />);
    await userEvent.click(screen.getByRole('button', { name: /reveal/i }));
    await userEvent.click(screen.getByRole('button', { name: /i understand/i }));
    expect(onConfirm).toHaveBeenCalled();
  });
});
