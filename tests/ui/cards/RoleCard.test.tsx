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

  describe('deterministic portrait variants (Task 4.9)', () => {
    it('same playerId always selects the same loyal-servant variant', () => {
      const { container: a } = render(<RoleCard role="loyal-servant" revealed playerId="player-abc" />);
      const { container: b } = render(<RoleCard role="loyal-servant" revealed playerId="player-abc" />);
      const srcA = a.querySelector('.pa-role-card-portrait')?.getAttribute('src');
      const srcB = b.querySelector('.pa-role-card-portrait')?.getAttribute('src');
      expect(srcA).toBe(srcB);
      expect(srcA).toMatch(/loyal-servant-[1-6]\.svg$/);
    });

    it('different playerIds may select different loyal-servant variants', () => {
      const { container: a } = render(<RoleCard role="loyal-servant" revealed playerId="alice" />);
      const { container: b } = render(<RoleCard role="loyal-servant" revealed playerId="bob" />);
      // At least verify both resolve to valid variants (they may coincidentally be same)
      expect(a.querySelector('.pa-role-card-portrait')?.getAttribute('src')).toMatch(/loyal-servant-[1-6]\.svg$/);
      expect(b.querySelector('.pa-role-card-portrait')?.getAttribute('src')).toMatch(/loyal-servant-[1-6]\.svg$/);
    });

    it('same playerId always selects the same minion variant', () => {
      const { container: a } = render(<RoleCard role="minion" revealed playerId="player-xyz" />);
      const { container: b } = render(<RoleCard role="minion" revealed playerId="player-xyz" />);
      const srcA = a.querySelector('.pa-role-card-portrait')?.getAttribute('src');
      const srcB = b.querySelector('.pa-role-card-portrait')?.getAttribute('src');
      expect(srcA).toBe(srcB);
      expect(srcA).toMatch(/minion-[1-3]\.svg$/);
    });

    it('loyal-servant without playerId falls back to variant 1', () => {
      const { container } = render(<RoleCard role="loyal-servant" revealed />);
      expect(container.querySelector('.pa-role-card-portrait')?.getAttribute('src')).toBe('/cards/portraits/loyal-servant-1.svg');
    });

    it('minion without playerId falls back to variant 1', () => {
      const { container } = render(<RoleCard role="minion" revealed />);
      expect(container.querySelector('.pa-role-card-portrait')?.getAttribute('src')).toBe('/cards/portraits/minion-1.svg');
    });

    it('non-variant role ignores playerId', () => {
      const { container } = render(<RoleCard role="merlin" revealed playerId="any-player" />);
      expect(container.querySelector('.pa-role-card-portrait')?.getAttribute('src')).toBe('/cards/portraits/merlin.svg');
    });

    it('variant index is stable across multiple renders of same component', () => {
      const pid = 'stable-player-id-test';
      const results = Array.from({ length: 5 }, () => {
        const { container } = render(<RoleCard role="loyal-servant" revealed playerId={pid} />);
        return container.querySelector('.pa-role-card-portrait')?.getAttribute('src');
      });
      expect(new Set(results).size).toBe(1);
    });
  });
});
