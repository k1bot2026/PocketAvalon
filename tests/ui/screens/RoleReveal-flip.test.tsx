import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { RoleReveal } from '@/ui/screens/RoleReveal';

describe('RoleReveal — card flip', () => {
  it('shows card back with tap hint before reveal', () => {
    render(<RoleReveal role="merlin" playerName="Arthur" onConfirm={vi.fn()} />);
    expect(screen.getByText(/tap to reveal your role/i)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /i understand/i })).not.toBeInTheDocument();
  });

  it('flipping reveals role content and hides tap hint', async () => {
    render(<RoleReveal role="merlin" playerName="Arthur" onConfirm={vi.fn()} />);
    await userEvent.click(screen.getByRole('button'));
    expect(screen.getByText(/^Merlin$/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /i understand/i })).toBeInTheDocument();
  });

  it('"I understand" button only appears after flip', async () => {
    render(<RoleReveal role="percival" playerName="Gwen" onConfirm={vi.fn()} />);
    expect(screen.queryByRole('button', { name: /i understand/i })).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('button'));
    expect(screen.getByRole('button', { name: /i understand/i })).toBeInTheDocument();
  });

  it('privacy greeting is always visible', () => {
    render(<RoleReveal role="merlin" playerName="Arthur" onConfirm={vi.fn()} />);
    expect(screen.getByText(/hold this phone privately, Arthur/i)).toBeInTheDocument();
  });
});
