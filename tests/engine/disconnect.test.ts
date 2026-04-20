import { describe, it, expect } from 'vitest';
import { setDisconnected, setReconnected, autoFillTeamVote } from '@/engine/disconnect';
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
        teamVotes: {}, approved: false,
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
        teamVotes: { b: 'approve' }, approved: false,
      }],
    };
    s = setDisconnected(s, 'b');
    s = autoFillTeamVote(s);
    expect(s.quests[0]!.teamVotes['b']).toBe('approve');
  });
});
