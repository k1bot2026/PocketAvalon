import { describe, it, expect } from 'vitest';
import type { Role, Allegiance, Player } from '@/engine/types';

describe('types', () => {
  it('Role and Allegiance compile', () => {
    const r: Role = 'merlin';
    const a: Allegiance = 'good';
    expect(r).toBe('merlin');
    expect(a).toBe('good');
  });

  it('Player shape includes role and allegiance', () => {
    const p: Player = {
      id: 'p1', name: 'A', avatarColor: '#aaa',
      role: 'loyal-servant', allegiance: 'good',
      disconnected: false, sittingOut: false,
    };
    expect(p.role).toBe('loyal-servant');
  });
});
