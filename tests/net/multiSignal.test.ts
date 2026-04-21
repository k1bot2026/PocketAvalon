import { describe, it, expect } from 'vitest';
import { tryStrategiesInOrder } from '@/net/multiSignal';

describe('tryStrategiesInOrder', () => {
  it('returns the first strategy that produces a peer within timeout', async () => {
    const fastRoom = { _strategy: 'nostr' };
    const s1 = () => Promise.resolve({ ok: false as const });
    const s2 = () => Promise.resolve({ ok: true as const, room: fastRoom });

    const result = await tryStrategiesInOrder([s1, s2], 100);
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.room).toBe(fastRoom);
  });

  it('returns error when all strategies fail', async () => {
    const s1 = () => Promise.resolve({ ok: false as const });
    const s2 = () => Promise.resolve({ ok: false as const });
    const result = await tryStrategiesInOrder([s1, s2], 100);
    expect(result.ok).toBe(false);
  });

  it('short-circuits on the first success (does not call later strategies)', async () => {
    const fastRoom = { _strategy: 'torrent' };
    let s2Called = false;
    const s1 = () => Promise.resolve({ ok: true as const, room: fastRoom });
    const s2 = () => { s2Called = true; return Promise.resolve({ ok: false as const }); };

    const result = await tryStrategiesInOrder([s1, s2], 100);
    expect(result.ok).toBe(true);
    expect(s2Called).toBe(false);
  });
});
