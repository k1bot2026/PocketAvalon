import { describe, it, expect } from 'vitest';
import { setDisconnected, setReconnected, autoFillTeamVote, autoFillQuestVote, kickPlayer } from '@/engine/disconnect';
import type { GameState, Player } from '@/engine/types';

const mkPlayer = (id: string, overrides: Partial<Player> = {}): Player => ({
  id, name: id.toUpperCase(), avatarColor: '#aaa',
  role: 'loyal-servant', allegiance: 'good',
  disconnected: false, sittingOut: false,
  ...overrides,
});

const baseState: GameState = {
  config: {} as GameState['config'],
  players: [mkPlayer('a'), mkPlayer('b'), mkPlayer('c')],
  leaderIndex: 0,
  phase: 'TEAM_PROPOSAL',
  nightBeatIndex: 0, nightBeats: [], currentRound: 1,
  currentProposal: [], rejectsThisRound: 0,
  questResults: [], quests: [], ladyHistory: [],
  lancelotSwapped: false, lancelotDeck: [],
};

describe('setDisconnected', () => {
  it('marks the named player as disconnected', () => {
    const s = setDisconnected(baseState, 'b');
    expect(s.players.find(p => p.id === 'b')?.disconnected).toBe(true);
    expect(s.players.find(p => p.id === 'a')?.disconnected).toBe(false);
  });

  it('is a no-op when the player is already disconnected', () => {
    const s1 = setDisconnected(baseState, 'b');
    const s2 = setDisconnected(s1, 'b');
    expect(s2).toBe(s1);
  });

  it('is a no-op when the player does not exist', () => {
    const s = setDisconnected(baseState, 'nonexistent');
    expect(s).toBe(baseState);
  });
});

describe('setReconnected', () => {
  it('clears the disconnected flag', () => {
    const s = setDisconnected(baseState, 'b');
    const r = setReconnected(s, 'b');
    expect(r.players.find(p => p.id === 'b')?.disconnected).toBe(false);
  });

  it('is a no-op on a connected player', () => {
    const s = setReconnected(baseState, 'b');
    expect(s).toBe(baseState);
  });
});

describe('autoFillTeamVote', () => {
  it('casts reject for every disconnected player who has not voted', () => {
    let s: GameState = {
      ...baseState,
      phase: 'TEAM_VOTE',
      quests: [{
        leaderId: 'a', proposedTeam: ['a', 'b'],
        teamVotes: {}, approved: false, questVotedBy: [],
      }],
    };
    s = setDisconnected(s, 'b');
    s = autoFillTeamVote(s);
    expect(s.quests[0]!.teamVotes['b']).toBe('reject');
  });

  it('is a no-op outside TEAM_VOTE', () => {
    const s: GameState = { ...baseState, phase: 'NIGHT_PHASE' };
    expect(autoFillTeamVote(s)).toBe(s);
  });

  it('does not overwrite an existing vote', () => {
    let s: GameState = {
      ...baseState,
      phase: 'TEAM_VOTE',
      quests: [{
        leaderId: 'a', proposedTeam: ['a', 'b'],
        teamVotes: { b: 'approve' }, approved: false, questVotedBy: [],
      }],
    };
    s = setDisconnected(s, 'b');
    s = autoFillTeamVote(s);
    expect(s.quests[0]!.teamVotes['b']).toBe('approve');
  });
});

describe('autoFillQuestVote', () => {
  const questState = (overrides: Partial<GameState>): GameState => ({
    ...baseState,
    phase: 'QUEST',
    quests: [{
      leaderId: 'a', proposedTeam: ['a', 'b'],
      teamVotes: { a: 'approve', b: 'approve', c: 'approve' },
      approved: true,
      questVotedBy: [],
      questVotes: [],
    }],
    ...overrides,
  });

  it('good disconnected player on team auto-votes success', () => {
    let s = questState({});
    s = { ...s, players: s.players.map(p => p.id === 'b' ? { ...p, allegiance: 'good', disconnected: true } : p) };
    s = autoFillQuestVote(s);
    expect(s.quests[0]!.questVotes).toEqual(['success']);
  });

  it('evil disconnected player on team auto-votes fail', () => {
    let s = questState({});
    s = { ...s, players: s.players.map(p => p.id === 'b' ? { ...p, allegiance: 'evil', disconnected: true } : p) };
    s = autoFillQuestVote(s);
    expect(s.quests[0]!.questVotes).toEqual(['fail']);
  });

  it('is a no-op if disconnected player is not on the team', () => {
    let s = questState({});
    s = { ...s, players: s.players.map(p => p.id === 'c' ? { ...p, disconnected: true } : p) };
    const result = autoFillQuestVote(s);
    expect(result).toBe(s);
  });

  it('is a no-op outside QUEST phase', () => {
    const s: GameState = { ...baseState, phase: 'TEAM_VOTE' };
    expect(autoFillQuestVote(s)).toBe(s);
  });
});

describe('kickPlayer', () => {
  it('marks the target as disconnected', () => {
    // baseState has leaderIndex: 0 → player 'a' is leader.
    // Target 'b' is not the leader.
    const s = kickPlayer(baseState, 'a', 'b');
    expect(s.players.find(p => p.id === 'b')?.disconnected).toBe(true);
  });

  it('throws if kicker is not the leader', () => {
    // Player 'c' tries to kick 'b', but the leader is 'a'.
    expect(() => kickPlayer(baseState, 'c', 'b')).toThrow(/only the leader/i);
  });

  it('throws if target does not exist', () => {
    expect(() => kickPlayer(baseState, 'a', 'ghost')).toThrow(/not in game/i);
  });

  it('is idempotent on an already-disconnected player (returns same state)', () => {
    const s1 = setDisconnected(baseState, 'b');
    const s2 = kickPlayer(s1, 'a', 'b');
    expect(s2).toBe(s1); // setDisconnected returns same reference when already disconnected
  });

  it('throws if target is the leader (cannot kick current leader)', () => {
    expect(() => kickPlayer(baseState, 'a', 'a')).toThrow(/cannot kick.*leader/i);
  });
});
