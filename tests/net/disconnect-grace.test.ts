import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { createHost } from '@/net/host';
import type { GameConfig, GameState } from '@/engine/types';

const seats = Array.from({ length: 5 }, (_, i) => ({ id: `p${i + 1}`, name: `P${i + 1}`, avatarColor: '#aaa' }));
const cfg: GameConfig = {
  playerCount: 5,
  roles: { merlin: true, percival: false, assassin: true, morgana: false, mordred: false, oberon: false },
  modules: { ladyOfTheLake: false, excalibur: false, sorcerer: false, lancelot: false },
  narration: { tts: true, language: 'en', beatTimerSeconds: 6, revealTimerSeconds: 10, hapticsOnly: false },
};

/** Boots a host up to QUEST phase with all players having approved the team. */
function bootToQuest(seed = 7): { host: ReturnType<typeof createHost>; team: string[] } {
  const host = createHost({
    seats, config: cfg, seed,
    sendClient: () => {},
    sendPrivate: () => {},
    sendSnapshot: () => {},
    sendRejectTo: () => {},
  });

  for (const s of seats) {
    host.applyClientAction({ type: 'action', action: { type: 'confirm-role-reveal', playerId: s.id } });
  }
  while (host.getState().phase === 'NIGHT_PHASE') {
    const lid = host.getState().players[host.getState().leaderIndex]!.id;
    host.applyClientAction({ type: 'action', action: { type: 'advance-night-beat', playerId: lid } });
  }

  const state = host.getState();
  const leaderId = state.players[state.leaderIndex]!.id;
  const nonLeader = state.players.find(p => p.id !== leaderId)!.id;
  const team = [leaderId, nonLeader];

  host.applyClientAction({ type: 'action', action: { type: 'propose-team', playerId: leaderId, team } });
  host.applyClientAction({ type: 'action', action: { type: 'confirm-team', playerId: leaderId } });
  for (const s of seats) {
    host.applyClientAction({ type: 'action', action: { type: 'team-vote', playerId: s.id, vote: 'approve' } });
  }
  host.applyLocalAction({ type: 'resolve-continue', playerId: leaderId });
  return { host, team };
}

describe('disconnect grace period (Task 2.6)', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('does NOT auto-fill quest vote immediately on disconnect', () => {
    const { host, team } = bootToQuest();
    expect(host.getState().phase).toBe('QUEST');

    const target = team[1]!;
    host.applyLocalAction({ type: 'set-disconnected', playerId: target });

    const state: GameState = host.getState();
    expect(state.players.find(p => p.id === target)?.disconnected).toBe(true);
    // questVotedBy must NOT contain the disconnected player yet — grace period active
    expect(state.quests.at(-1)!.questVotedBy).not.toContain(target);
  });

  it('auto-fills quest vote after 30 seconds have elapsed', () => {
    const { host, team } = bootToQuest();
    expect(host.getState().phase).toBe('QUEST');

    const target = team[1]!;
    host.applyLocalAction({ type: 'set-disconnected', playerId: target });

    // 29 seconds — no auto-fill yet
    vi.advanceTimersByTime(29_000);
    expect(host.getState().quests.at(-1)!.questVotedBy).not.toContain(target);

    // 2 more seconds (31s total) — auto-fill fires
    vi.advanceTimersByTime(2_000);
    expect(host.getState().quests.at(-1)!.questVotedBy).toContain(target);
  });

  it('cancels the grace timer if player reconnects within 30 seconds', () => {
    const { host, team } = bootToQuest();
    expect(host.getState().phase).toBe('QUEST');

    const target = team[1]!;
    host.applyLocalAction({ type: 'set-disconnected', playerId: target });

    vi.advanceTimersByTime(15_000);
    host.applyLocalAction({ type: 'set-reconnected', playerId: target });

    // Advance past 30s — timer should have been cancelled, no auto-fill
    vi.advanceTimersByTime(20_000);
    expect(host.getState().quests.at(-1)!.questVotedBy).not.toContain(target);
  });

  it('auto-fills quest vote immediately on kick (no grace period)', () => {
    const { host, team } = bootToQuest();
    expect(host.getState().phase).toBe('QUEST');

    const state = host.getState();
    const leaderId = state.players[state.leaderIndex]!.id;
    const kickTarget = team.find(id => id !== leaderId)!;

    host.applyLocalAction({ type: 'kick', playerId: leaderId, targetId: kickTarget });
    // Kick should auto-fill immediately (no grace)
    expect(host.getState().quests.at(-1)!.questVotedBy).toContain(kickTarget);
  });
});
