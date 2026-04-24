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

describe('plot-play action (Task 5.4)', () => {
  it('accepts valid plot-play with targets', () => {
    const msg = { type: 'action', action: { type: 'plot-play', playerId: 'p1', cardId: 'charge', targets: {} } };
    expect(ClientMessage.safeParse(msg).success).toBe(true);
  });

  it('accepts plot-play with string targets', () => {
    const msg = { type: 'action', action: { type: 'plot-play', playerId: 'p1', cardId: 'restore-your-honor', targets: { victim: 'p2' } } };
    expect(ClientMessage.safeParse(msg).success).toBe(true);
  });

  it('rejects plot-play missing cardId', () => {
    const msg = { type: 'action', action: { type: 'plot-play', playerId: 'p1', targets: {} } };
    expect(ClientMessage.safeParse(msg).success).toBe(false);
  });

  it('rejects plot-play missing targets', () => {
    const msg = { type: 'action', action: { type: 'plot-play', playerId: 'p1', cardId: 'charge' } };
    expect(ClientMessage.safeParse(msg).success).toBe(false);
  });
});

describe('plot-public host message (Task 5.4)', () => {
  it('accepts valid plot-public', () => {
    const msg = { type: 'plot-public', playerId: 'p1', cardId: 'charge', revealed: null };
    expect(HostMessage.safeParse(msg).success).toBe(true);
  });

  it('accepts plot-public with object revealed payload', () => {
    const msg = { type: 'plot-public', playerId: 'p1', cardId: 'show-your-strength', revealed: { allegiance: 'good' } };
    expect(HostMessage.safeParse(msg).success).toBe(true);
  });

  it('rejects plot-public missing cardId', () => {
    const msg = { type: 'plot-public', playerId: 'p1', revealed: null };
    expect(HostMessage.safeParse(msg).success).toBe(false);
  });
});

describe('plot-private host message (Task 5.4)', () => {
  it('accepts valid plot-private', () => {
    const msg = { type: 'plot-private', payload: { ambushVote: 'fail' } };
    expect(HostMessage.safeParse(msg).success).toBe(true);
  });

  it('accepts plot-private with null payload', () => {
    const msg = { type: 'plot-private', payload: null };
    expect(HostMessage.safeParse(msg).success).toBe(true);
  });

  it('accepts plot-private with missing payload key (payload=unknown allows undefined)', () => {
    const msg = { type: 'plot-private' };
    expect(HostMessage.safeParse(msg).success).toBe(true);
  });
});
