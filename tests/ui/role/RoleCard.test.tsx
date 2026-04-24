import { describe, it, expect } from 'vitest';
import { render } from '@testing-library/react';
import { RoleCard } from '@/ui/role/RoleCard';

describe('RoleCard — allegiance data attribute', () => {
  const goodRoles = ['merlin', 'percival', 'loyal-servant', 'lancelot-good', 'cleric', 'troublemaker', 'untrustworthy-servant'] as const;
  const evilRoles = ['assassin', 'morgana', 'mordred', 'oberon', 'minion', 'sorcerer', 'lancelot-evil', 'lunatic', 'brute', 'revealer', 'trickster'] as const;

  for (const role of goodRoles) {
    it(`${role} renders data-allegiance="good"`, () => {
      const { container } = render(<RoleCard role={role} />);
      expect(container.querySelector('.pa-role-card')).toHaveAttribute('data-allegiance', 'good');
    });
  }

  for (const role of evilRoles) {
    it(`${role} renders data-allegiance="evil"`, () => {
      const { container } = render(<RoleCard role={role} />);
      expect(container.querySelector('.pa-role-card')).toHaveAttribute('data-allegiance', 'evil');
    });
  }
});
