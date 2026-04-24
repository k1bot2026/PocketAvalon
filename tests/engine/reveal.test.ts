import { describe, it, expect } from 'vitest';
import { resolveClaimedAllegiance, troublemakerReveal } from '@/engine/reveal';
import type { Player } from '@/engine/types';

const P = (role: Player['role'], allegiance: Player['allegiance']): Player => ({
  id: 'p1', name: 'P1', avatarColor: '#aaa', role, allegiance,
  disconnected: false, sittingOut: false,
});

describe('resolveClaimedAllegiance (Task 4.6)', () => {
  it('Trickster may claim their true allegiance (evil)', () => {
    const { revealed, wasLie } = resolveClaimedAllegiance(P('trickster', 'evil'), 'evil', false);
    expect(revealed).toBe('evil');
    expect(wasLie).toBe(false);
  });

  it('Trickster may claim the opposite allegiance (good) — lies are legal', () => {
    const { revealed, wasLie } = resolveClaimedAllegiance(P('trickster', 'evil'), 'good', false);
    expect(revealed).toBe('good');
    expect(wasLie).toBe(true);
  });

  it('normal evil player claiming true allegiance is accepted', () => {
    const { revealed, wasLie } = resolveClaimedAllegiance(P('assassin', 'evil'), 'evil', false);
    expect(revealed).toBe('evil');
    expect(wasLie).toBe(false);
  });

  it('normal evil player claiming false allegiance throws', () => {
    expect(() => resolveClaimedAllegiance(P('assassin', 'evil'), 'good', false)).toThrow();
  });

  it('normal good player claiming true allegiance is accepted', () => {
    const { revealed, wasLie } = resolveClaimedAllegiance(P('loyal-servant', 'good'), 'good', false);
    expect(revealed).toBe('good');
    expect(wasLie).toBe(false);
  });

  it('normal good player claiming false allegiance throws', () => {
    expect(() => resolveClaimedAllegiance(P('loyal-servant', 'good'), 'evil', false)).toThrow();
  });
});

describe('troublemakerReveal (Task 4.7)', () => {
  it('Troublemaker reveal always shows evil (flipped from actual good)', () => {
    const { revealed, wasLie } = troublemakerReveal(P('troublemaker', 'good'), false);
    expect(revealed).toBe('evil');
    expect(wasLie).toBe(true);
  });

  it('troublemakerReveal returns flipped allegiance regardless of lancelotSwapped', () => {
    const result = troublemakerReveal(P('troublemaker', 'good'), true);
    expect(result.revealed).toBe('evil');
  });

  it('non-Troublemaker passed to troublemakerReveal throws', () => {
    expect(() => troublemakerReveal(P('loyal-servant', 'good'), false)).toThrow();
  });
});
