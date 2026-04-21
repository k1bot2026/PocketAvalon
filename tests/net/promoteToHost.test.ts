import { describe, it, expect } from 'vitest';
import { shouldPromoteSelf } from '@/net/promoteToHost';
import type { GameState } from '@/engine/types';

const mkState = (players: Array<{ id: string; disconnected?: boolean }>, leaderIndex: number) =>
  ({ players: players.map(p => ({ ...p, disconnected: p.disconnected ?? false })), leaderIndex } as unknown as GameState);

describe('shouldPromoteSelf', () => {
  it('returns true if pickNewHost chooses this player', () => {
    const s = mkState([{ id: 'a' }, { id: 'b' }, { id: 'c' }], 1);
    // leaderIndex 1 is 'b'. pickNewHost starts at leaderIndex and skips deadHost 'a'.
    // Ordering: [b, c, a]. Skip a (dead host). First eligible = b.
    expect(shouldPromoteSelf(s, 'a', 'b')).toBe(true);
  });

  it('returns false if pickNewHost chooses someone else', () => {
    const s = mkState([{ id: 'a' }, { id: 'b' }, { id: 'c' }], 1);
    expect(shouldPromoteSelf(s, 'a', 'c')).toBe(false);
  });

  it('returns false when no eligible candidate exists', () => {
    const s = mkState([{ id: 'a' }, { id: 'b', disconnected: true }], 0);
    // Only 'a' (dead host) and 'b' (disconnected). No candidate → null.
    expect(shouldPromoteSelf(s, 'a', 'b')).toBe(false);
  });
});
