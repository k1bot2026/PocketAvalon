import { describe, it, expect } from 'vitest';
import { pickNewHost } from '@/net/migration';
import type { GameState } from '@/engine/types';

const mk = (players: Array<{ id: string; disconnected: boolean }>, leaderIndex: number) =>
  ({ players, leaderIndex } as unknown as GameState);

describe('pickNewHost', () => {
  it('prefers the current leader', () => {
    const s = mk([{ id: 'a', disconnected: false }, { id: 'b', disconnected: false }], 1);
    expect(pickNewHost(s, 'a')).toBe('b');
  });

  it('skips disconnected candidates', () => {
    const s = mk([
      { id: 'a', disconnected: false },
      { id: 'b', disconnected: true },
      { id: 'c', disconnected: false },
    ], 1);
    expect(pickNewHost(s, 'a')).toBe('c');
  });
});
