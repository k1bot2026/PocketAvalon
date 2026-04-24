import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ViewRoleBadge } from '@/ui/role/ViewRoleBadge';

describe('ViewRoleBadge', () => {
  it('renders the badge button', () => {
    render(<ViewRoleBadge role="merlin" />);
    expect(screen.getByRole('button', { name: /view my role/i })).toBeInTheDocument();
  });

  it('no modal on initial render', () => {
    render(<ViewRoleBadge role="merlin" />);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('opens modal with RoleCard when badge tapped', async () => {
    render(<ViewRoleBadge role="merlin" />);
    await userEvent.click(screen.getByRole('button', { name: /view my role/i }));
    expect(screen.getByRole('dialog', { name: /your role/i })).toBeInTheDocument();
    expect(screen.getByText(/^Merlin$/)).toBeInTheDocument();
  });

  it('shows "Tap anywhere to hide" hint in modal', async () => {
    render(<ViewRoleBadge role="merlin" />);
    await userEvent.click(screen.getByRole('button', { name: /view my role/i }));
    expect(screen.getByText(/tap anywhere to hide/i)).toBeInTheDocument();
  });

  it('closes modal when overlay backdrop is clicked', async () => {
    render(<ViewRoleBadge role="merlin" />);
    await userEvent.click(screen.getByRole('button', { name: /view my role/i }));
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('dialog'));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('does not close when modal card itself is clicked', async () => {
    render(<ViewRoleBadge role="merlin" />);
    await userEvent.click(screen.getByRole('button', { name: /view my role/i }));
    await userEvent.click(screen.getByText(/^Merlin$/));
    expect(screen.getByRole('dialog')).toBeInTheDocument();
  });

  it('shows revealed indicator dot when revealed prop is true', () => {
    render(<ViewRoleBadge role="merlin" revealed />);
    expect(screen.getByLabelText('Revealed')).toBeInTheDocument();
  });

  it('no revealed dot when revealed is false', () => {
    render(<ViewRoleBadge role="merlin" />);
    expect(screen.queryByLabelText('Revealed')).not.toBeInTheDocument();
  });
});
