import { describe, it, expect } from 'vitest';
import { ClientMessage, HostMessage, ActionSchema } from '@/net/protocol';

describe('protocol', () => {
  it('accepts a propose-team action', () => {
    const res = ActionSchema.safeParse({ type: 'propose-team', playerId: 'p1', team: ['p2', 'p3'] });
    expect(res.success).toBe(true);
  });

  it('rejects an unknown action type', () => {
    const res = ActionSchema.safeParse({ type: 'mystery' });
    expect(res.success).toBe(false);
  });

  it('parses a private host message', () => {
    const res = HostMessage.safeParse({ type: 'private', payload: { role: 'merlin', observations: [] } });
    expect(res.success).toBe(true);
  });

  it('rejects malformed ClientMessage', () => {
    expect(ClientMessage.safeParse({ type: 'action' }).success).toBe(false);
  });
});

describe('set-disconnected action', () => {
  it('accepts valid message', () => {
    const msg = { type: 'action', action: { type: 'set-disconnected', playerId: 'a' } };
    expect(ClientMessage.safeParse(msg).success).toBe(true);
  });

  it('rejects missing playerId', () => {
    const msg = { type: 'action', action: { type: 'set-disconnected' } };
    expect(ClientMessage.safeParse(msg).success).toBe(false);
  });
});

describe('set-reconnected action', () => {
  it('accepts valid message', () => {
    const msg = { type: 'action', action: { type: 'set-reconnected', playerId: 'a' } };
    expect(ClientMessage.safeParse(msg).success).toBe(true);
  });

  it('rejects missing playerId', () => {
    const msg = { type: 'action', action: { type: 'set-reconnected' } };
    expect(ClientMessage.safeParse(msg).success).toBe(false);
  });
});
