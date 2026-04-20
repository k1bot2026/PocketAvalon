import { describe, it, expect } from 'vitest';
import { startGame } from '@/engine/startGame';
import { beginProposal } from '@/engine/phases';
import { proposeTeam, confirmTeam, castTeamVote, tallyTeamVote } from '@/engine/voting';
import type { GameConfig, GameState } from '@/engine/types';

const seats = Array.from({ length: 5 }, (_, i) => ({ id: `p${i+1}`, name: `P${i+1}`, avatarColor: '#aaa' }));
const cfg: GameConfig = {
  playerCount: 5,
  roles: { merlin: true, percival: false, assassin: true, morgana: false, mordred: false, oberon: false },
  modules: { ladyOfTheLake: false, excalibur: false, sorcerer: false, lancelot: false },
  narration: { tts: true, language: 'en', beatTimerSeconds: 6, revealTimerSeconds: 10, hapticsOnly: false },
};

const leaderId = (s: GameState) => s.players[s.leaderIndex]!.id;

describe('team proposal', () => {
  it('proposeTeam stages N players for the current quest (round 1 → team size 2)', () => {
    let s = startGame(seats, cfg, 1);
    s = beginProposal(s);
    s = proposeTeam(s, leaderId(s), ['p1', 'p2']);
    expect(s.currentProposal).toEqual(['p1', 'p2']);
  });

  it('proposeTeam rejects the wrong team size', () => {
    let s = startGame(seats, cfg, 1);
    s = beginProposal(s);
    expect(() => proposeTeam(s, leaderId(s), ['p1'])).toThrow();
  });

  it('proposeTeam rejects non-leader players', () => {
    let s = startGame(seats, cfg, 1);
    s = beginProposal(s);
    const notLeader = s.players.find(p => p.id !== leaderId(s))!.id;
    expect(() => proposeTeam(s, notLeader, ['p1', 'p2'])).toThrow();
  });

  it('confirmTeam moves to TEAM_VOTE', () => {
    let s = startGame(seats, cfg, 1);
    s = beginProposal(s);
    s = proposeTeam(s, leaderId(s), ['p1', 'p2']);
    s = confirmTeam(s, leaderId(s));
    expect(s.phase).toBe('TEAM_VOTE');
  });

  it('tallyTeamVote approves on majority and moves to QUEST', () => {
    let s = startGame(seats, cfg, 1);
    s = beginProposal(s);
    s = proposeTeam(s, leaderId(s), ['p1', 'p2']);
    s = confirmTeam(s, leaderId(s));
    s = castTeamVote(s, 'p1', 'approve');
    s = castTeamVote(s, 'p2', 'approve');
    s = castTeamVote(s, 'p3', 'approve');
    s = castTeamVote(s, 'p4', 'reject');
    s = castTeamVote(s, 'p5', 'reject');
    s = tallyTeamVote(s);
    expect(s.phase).toBe('QUEST');
  });

  it('rejection increments rejectsThisRound and rotates leader', () => {
    let s = startGame(seats, cfg, 1);
    const leader0 = s.leaderIndex;
    s = beginProposal(s);
    s = proposeTeam(s, s.players[leader0]!.id, ['p1', 'p2']);
    s = confirmTeam(s, s.players[leader0]!.id);
    for (const p of s.players) s = castTeamVote(s, p.id, 'reject');
    s = tallyTeamVote(s);
    expect(s.rejectsThisRound).toBe(1);
    expect(s.phase).toBe('TEAM_PROPOSAL');
    expect(s.leaderIndex).toBe((leader0 + 1) % s.players.length);
  });

  it('5 consecutive rejects → evil wins (GAME_OVER)', () => {
    let s = startGame(seats, cfg, 1);
    s = beginProposal(s);
    for (let r = 0; r < 5; r++) {
      s = proposeTeam(s, leaderId(s), ['p1', 'p2']);
      s = confirmTeam(s, leaderId(s));
      for (const p of s.players) s = castTeamVote(s, p.id, 'reject');
      s = tallyTeamVote(s);
    }
    expect(s.phase).toBe('GAME_OVER');
    expect(s.winner).toBe('evil');
  });
});
