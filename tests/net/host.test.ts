import { describe, it, expect, vi } from 'vitest';
import { createHost, type Host } from '@/net/host';
import type { GameConfig, GameState } from '@/engine/types';

const seats = Array.from({ length: 5 }, (_, i) => ({ id: `p${i+1}`, name: `P${i+1}`, avatarColor: '#aaa' }));
const cfg: GameConfig = {
  playerCount: 5,
  roles: { merlin: true, percival: false, assassin: true, morgana: false, mordred: false, oberon: false },
  modules: { ladyOfTheLake: false, excalibur: false, sorcerer: false, lancelot: false },
  narration: { tts: true, language: 'en', beatTimerSeconds: 6, revealTimerSeconds: 10, hapticsOnly: false },
};

/**
 * Drive a fresh host through role-confirmations and night beats up to
 * the first TEAM_VOTE. Returns { host, leaderId, team } so tests can
 * target the leader and a specific team member.
 */
function bootToTeamVote(seed = 7): { host: Host; leaderId: string; team: string[] } {
  const host = createHost({
    seats, config: cfg, seed,
    sendClient: () => {},
    sendPrivate: () => {},
    sendSnapshot: () => {},
    sendRejectTo: () => {},
  });

  // All players confirm role reveal → transitions to NIGHT_PHASE.
  for (const s of seats) {
    host.applyClientAction({ type: 'action', action: { type: 'confirm-role-reveal', playerId: s.id } });
  }

  // Walk night beats until we land in TEAM_PROPOSAL.
  // The host calls beginProposal() when the beat reaches NIGHT_ALL_WAKE.
  while (host.getState().phase === 'NIGHT_PHASE') {
    const leaderId = host.getState().players[host.getState().leaderIndex]!.id;
    host.applyClientAction({
      type: 'action',
      action: { type: 'advance-night-beat', playerId: leaderId },
    });
  }

  const state = host.getState();
  expect(state.phase).toBe('TEAM_PROPOSAL');

  const leaderId = state.players[state.leaderIndex]!.id;
  // First round in a 5-player game requires a team of 2.
  const nonLeader = state.players.find(p => p.id !== leaderId)!.id;
  const team = [leaderId, nonLeader];

  host.applyClientAction({ type: 'action', action: { type: 'propose-team', playerId: leaderId, team } });
  host.applyClientAction({ type: 'action', action: { type: 'confirm-team', playerId: leaderId } });
  expect(host.getState().phase).toBe('TEAM_VOTE');

  return { host, leaderId, team };
}

describe('createHost', () => {
  it('broadcasts public state on each action', () => {
    const sendClient = vi.fn();
    const sendPrivate = vi.fn();
    const sendSnapshot = vi.fn();
    const host = createHost({ seats, config: cfg, seed: 7, sendClient, sendPrivate, sendSnapshot });
    host.applyClientAction({ type: 'action', action: { type: 'confirm-role-reveal', playerId: 'p1' } });
    expect(sendClient).toHaveBeenCalled();
  });

  it('rejects an action with a structured reason', () => {
    const rejects: string[] = [];
    const host = createHost({
      seats, config: cfg, seed: 7,
      sendClient: () => {},
      sendPrivate: () => {},
      sendSnapshot: () => {},
      sendRejectTo: (_id, reason) => rejects.push(reason),
    });
    host.applyClientAction({ type: 'action', action: { type: 'confirm-team', playerId: 'not-leader' } });
    expect(rejects[0]).toMatch(/leader|phase/i);
  });
});

describe('host disconnect integration', () => {
  it('set-disconnected action marks player and auto-fills TEAM_VOTE', () => {
    const { host, leaderId, team } = bootToTeamVote();
    // Pick a player on the ballot who is not the leader.
    const target = team.find(id => id !== leaderId) ?? team[0]!;

    host.applyLocalAction({ type: 'set-disconnected', playerId: target });

    const state: GameState = host.getState();
    expect(state.players.find(p => p.id === target)?.disconnected).toBe(true);
    const quest = state.quests[state.quests.length - 1]!;
    expect(quest.teamVotes[target]).toBe('reject');
  });

  it('set-reconnected clears the disconnected flag', () => {
    const { host, leaderId, team } = bootToTeamVote();
    const target = team.find(id => id !== leaderId) ?? team[0]!;

    host.applyLocalAction({ type: 'set-disconnected', playerId: target });
    expect(host.getState().players.find(p => p.id === target)?.disconnected).toBe(true);

    host.applyLocalAction({ type: 'set-reconnected', playerId: target });
    expect(host.getState().players.find(p => p.id === target)?.disconnected).toBe(false);
  });

  it('kick action from non-leader is rejected; from leader marks target disconnected', () => {
    const rejects: string[] = [];
    const { host, leaderId } = bootToTeamVote();
    // Replace the rejectTo handler for the remainder of the test.
    // Since createHost closed over the original sendRejectTo, we can't swap it
    // at runtime — instead we start a fresh host wired with a capturing reject.
    // Do it inline:
    const host2 = createHost({
      seats, config: cfg, seed: 7,
      sendClient: () => {},
      sendPrivate: () => {},
      sendSnapshot: () => {},
      sendRejectTo: (_id, reason) => rejects.push(reason),
    });
    // Drive host2 up to the same TEAM_VOTE state so kick() has a valid phase.
    for (const s of seats) {
      host2.applyClientAction({ type: 'action', action: { type: 'confirm-role-reveal', playerId: s.id } });
    }
    while (host2.getState().phase === 'NIGHT_PHASE') {
      const lid = host2.getState().players[host2.getState().leaderIndex]!.id;
      host2.applyClientAction({ type: 'action', action: { type: 'advance-night-beat', playerId: lid } });
    }
    const st = host2.getState();
    const leader2 = st.players[st.leaderIndex]!.id;
    const nonLeader2 = st.players.find(p => p.id !== leader2)!.id;
    const anotherNonLeader = st.players.find(p => p.id !== leader2 && p.id !== nonLeader2)!.id;

    // Non-leader attempts to kick → expect rejection captured.
    host2.applyClientAction({
      type: 'action',
      action: { type: 'kick', playerId: nonLeader2, targetId: anotherNonLeader },
    });
    expect(rejects.some(r => /leader/i.test(r))).toBe(true);
    expect(host2.getState().players.find(p => p.id === anotherNonLeader)?.disconnected).toBe(false);

    // Leader on the original host successfully kicks a non-leader.
    const kickTarget = host.getState().players.find(p => p.id !== leaderId)!.id;
    host.applyLocalAction({ type: 'kick', playerId: leaderId, targetId: kickTarget });
    expect(host.getState().players.find(p => p.id === kickTarget)?.disconnected).toBe(true);
  });

  it('excalibur-flip is still rejected with "not yet implemented"', () => {
    const rejects: string[] = [];
    const host = createHost({
      seats, config: cfg, seed: 7,
      sendClient: () => {},
      sendPrivate: () => {},
      sendSnapshot: () => {},
      sendRejectTo: (_id, reason) => rejects.push(reason),
    });
    host.applyClientAction({
      type: 'action',
      action: { type: 'excalibur-flip', playerId: 'p1', targetId: 'p2' },
    });
    expect(rejects.some(r => /not yet implemented/i.test(r))).toBe(true);
  });
});
