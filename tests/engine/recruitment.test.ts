import { describe, it, expect } from 'vitest';
import { startGame } from '@/engine/startGame';
import { shouldEnterRecruitment, resolveRecruitment } from '@/engine/recruitment';
import type { GameConfig, GameState } from '@/engine/types';

const seats = (n: number) => Array.from({ length: n }, (_, i) => ({ id: `p${i + 1}`, name: `P${i + 1}`, avatarColor: '#aaa' }));

const baseCfg = (extra: Partial<GameConfig['roles']> = {}): GameConfig => ({
  playerCount: 7,
  roles: { merlin: true, percival: false, assassin: true, morgana: false, mordred: false, oberon: false, ...extra },
  modules: { ladyOfTheLake: false, excalibur: false, sorcerer: false, lancelot: false },
  narration: { tts: false, language: 'en', beatTimerSeconds: 6, revealTimerSeconds: 10, hapticsOnly: false },
});

function makeRecruitmentState(seed = 42): GameState {
  const cfg = baseCfg({ 'untrustworthy-servant': true });
  let s = startGame(seats(7), cfg, seed) as GameState;
  s = { ...s, phase: 'RECRUITMENT' };
  return s;
}

describe('shouldEnterRecruitment', () => {
  it('returns true when untrustworthy-servant is alive and in game', () => {
    const cfg = baseCfg({ 'untrustworthy-servant': true });
    let s = startGame(seats(7), cfg, 1) as GameState;
    s = { ...s, phase: 'QUEST_RESOLVED' };
    expect(shouldEnterRecruitment(s)).toBe(true);
  });

  it('returns false when no untrustworthy-servant in roster', () => {
    const cfg = baseCfg();
    let s = startGame(seats(7), cfg, 1) as GameState;
    s = { ...s, phase: 'QUEST_RESOLVED' };
    expect(shouldEnterRecruitment(s)).toBe(false);
  });

  it('returns false when untrustworthy-servant is disconnected (treated as knocked out)', () => {
    const cfg = baseCfg({ 'untrustworthy-servant': true });
    let s = startGame(seats(7), cfg, 1) as GameState;
    s = {
      ...s,
      phase: 'QUEST_RESOLVED',
      players: s.players.map(p =>
        p.role === 'untrustworthy-servant' ? { ...p, disconnected: true } : p,
      ),
    };
    expect(shouldEnterRecruitment(s)).toBe(false);
  });
});

describe('resolveRecruitment — correct guess', () => {
  it('flips US to evil and transitions to ASSASSINATION', () => {
    const s = makeRecruitmentState();
    const us = s.players.find(p => p.role === 'untrustworthy-servant')!;
    const assassin = s.players.find(p => p.role === 'assassin')!;
    const next = resolveRecruitment(s, assassin.id, us.id);
    const usAfter = next.players.find(p => p.role === 'untrustworthy-servant')!;
    expect(usAfter.allegiance).toBe('evil');
    expect(usAfter.recruitedAt).toBe(s.currentRound);
    expect(next.phase).toBe('ASSASSINATION');
    // shooterId stored so Recruitment screen can pass the US as shooter
    expect(next.assassinationShooterId).toBe(us.id);
  });

  it('only the assassin can call resolveRecruitment', () => {
    const s = makeRecruitmentState();
    const us = s.players.find(p => p.role === 'untrustworthy-servant')!;
    const notAssassin = s.players.find(p => p.allegiance === 'good' && p.role !== 'untrustworthy-servant')!;
    expect(() => resolveRecruitment(s, notAssassin.id, us.id)).toThrow();
  });
});

describe('resolveRecruitment — wrong guess', () => {
  it('goes to standard ASSASSINATION with no shooter override', () => {
    const s = makeRecruitmentState();
    const assassin = s.players.find(p => p.role === 'assassin')!;
    const notUS = s.players.find(p => p.allegiance === 'good' && p.role !== 'untrustworthy-servant')!;
    const next = resolveRecruitment(s, assassin.id, notUS.id);
    expect(next.phase).toBe('ASSASSINATION');
    expect(next.assassinationShooterId).toBeUndefined();
    // US stays good
    const usAfter = next.players.find(p => p.role === 'untrustworthy-servant')!;
    expect(usAfter.allegiance).toBe('good');
  });
});

describe('tallyQuest routes to RECRUITMENT', () => {
  it('routes to RECRUITMENT instead of ASSASSINATION when US alive and good wins 3 quests', async () => {
    const { tallyQuest } = await import('@/engine/quest');
    const cfg = baseCfg({ 'untrustworthy-servant': true });
    let s = startGame(seats(7), cfg, 9) as GameState;
    // Manually set up: 2 prior successes + one active quest ready to tally (all voted success)
    s = {
      ...s,
      phase: 'QUEST',
      questResults: ['success', 'success', null, null, null],
      currentRound: 3,
      quests: [
        ...s.quests,
        {
          leaderId: s.players[0].id,
          proposedTeam: [s.players[0].id, s.players[1].id],
          teamVotes: {},
          approved: true,
          questVotedBy: [s.players[0].id, s.players[1].id],
          questVotes: ['success', 'success'],
        },
      ],
    };
    const next = tallyQuest(s);
    expect(next.phase).toBe('RECRUITMENT');
  });
});
