import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { RoleCard } from '@/ui/cards/RoleCard';

describe('RoleCard', () => {
  it('shows role name for merlin', () => {
    render(<RoleCard role="merlin" revealed />);
    expect(screen.getByText(/merlin/i)).toBeInTheDocument();
  });

  it('shows role name for assassin', () => {
    render(<RoleCard role="assassin" revealed />);
    expect(screen.getByText(/assassin/i)).toBeInTheDocument();
  });

  it('shows one-line effect text', () => {
    render(<RoleCard role="merlin" revealed />);
    expect(screen.getByTestId('role-card-effect')).toBeInTheDocument();
  });

  it('shows allegiance badge', () => {
    render(<RoleCard role="merlin" revealed />);
    expect(screen.getByTestId('role-card-badge')).toBeInTheDocument();
  });

  it('marks front face as aria-hidden when not revealed', () => {
    const { container } = render(<RoleCard role="merlin" revealed={false} />);
    const front = container.querySelector('.pa-card-face--front');
    expect(front).toHaveAttribute('aria-hidden', 'true');
  });

  it('shows portrait image when revealed', () => {
    const { container } = render(<RoleCard role="merlin" revealed />);
    expect(container.querySelector('img')).toBeInTheDocument();
  });
});
