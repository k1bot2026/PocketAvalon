import { describe, it, expect } from 'vitest';
import { makeRng, shuffle } from '@/engine/rng';

describe('rng', () => {
  it('makeRng(seed) is deterministic', () => {
    const a = makeRng(42);
    const b = makeRng(42);
    expect(a()).toEqual(b());
    expect(a()).toEqual(b());
  });

  it('shuffle(arr, rng) preserves members and is deterministic', () => {
    const arr = [1, 2, 3, 4, 5];
    const a = shuffle(arr, makeRng(7));
    const b = shuffle(arr, makeRng(7));
    expect(a).toEqual(b);
    expect([...a].sort()).toEqual([1, 2, 3, 4, 5]);
  });
});
