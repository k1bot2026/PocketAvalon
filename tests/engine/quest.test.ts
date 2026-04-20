import { describe, it, expect } from 'vitest';
import { startGame } from '@/engine/startGame';
import { beginProposal } from '@/engine/phases';
import { proposeTeam, confirmTeam, castTeamVote, tallyTeamVote } from '@/engine/voting';
import { castQuestVote, tallyQuest } from '@/engine/quest';
import type { GameConfig, GameState } from '@/engine/types';

const seats = Array.from({ length: 7 }, (_, i) => ({ id: `p${i+1}`, name: `P${i+1}`, avatarColor: '#aaa' }));
const cfg: GameConfig = {
  playerCount: 7,
  roles: { merlin: true, percival: false, assassin: true, morgana: false, mordred: false, oberon: false },
  modules: { ladyOfTheLake: false, excalibur: false, sorcerer: false, lancelot: false },
  narration: { tts: true, language: 'en', beatTimerSeconds: 6, revealTimerSeconds: 10, hapticsOnly: false },
};

const leaderId = (s: GameState) => s.players[s.leaderIndex]!.id;

function approveAnyTeam(s: GameState, teamIds: string[]): GameState {
  s = beginProposal(s);
  s = proposeTeam(s, leaderId(s), teamIds);
  s = confirmTeam(s, leaderId(s));
  for (const p of s.players) s = castTeamVote(s, p.id, 'approve');
  s = tallyTeamVote(s);
  return s;
}

describe('quest', () => {
  it('good-aligned players cannot vote Fail', () => {
    let s = startGame(seats, cfg, 1);
    const good = s.players.find(p => p.allegiance === 'good')!.id;
    const teamSize = 2;
    s = approveAnyTeam(s, s.players.slice(0, teamSize).map(p => p.id));
    const goodOnTeam = s.currentProposal.find(id => s.players.find(pp => pp.id === id)!.allegiance === 'good');
    if (goodOnTeam) {
      expect(() => castQuestVote(s, goodOnTeam, 'fail')).toThrow();
    }
    expect(() => castQuestVote(s, good, 'success')).not.toThrow();
  });

  it('quest 4 at 7 players requires 2 fails to fail', () => {
    let s = startGame(seats, cfg, 1);
    s = { ...s, currentRound: 4 };
    const teamIds = s.players.slice(0, 4).map(p => p.id);
    s = approveAnyTeam(s, teamIds);
    for (let i = 0; i < teamIds.length; i++) {
      s = castQuestVote(s, teamIds[i]!, i === 0 ? 'fail' : 'success');
    }
    s = tallyQuest(s);
    expect(s.quests.at(-1)?.result).toBe('success');
  });
});
