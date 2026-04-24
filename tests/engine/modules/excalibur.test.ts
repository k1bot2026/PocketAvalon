import { describe, it, expect } from 'vitest';
import { assignExcalibur, flipExcalibur } from '@/engine/modules/excalibur';
import { startGame } from '@/engine/startGame';
import type { GameConfig, GameState, QuestRecord } from '@/engine/types';

const seats = Array.from({ length: 7 }, (_, i) => ({ id: `p${i+1}`, name: `P${i+1}`, avatarColor: '#aaa' }));
const cfg: GameConfig = {
  playerCount: 7,
  roles: { merlin: true, percival: false, assassin: true, morgana: false, mordred: false, oberon: false },
  modules: { ladyOfTheLake: false, excalibur: true, sorcerer: false, lancelot: false },
  narration: { tts: true, language: 'en', beatTimerSeconds: 6, revealTimerSeconds: 10, hapticsOnly: false },
};

describe('Excalibur', () => {
  it('leader assigns Excalibur to a team member only', () => {
    let s: GameState = startGame(seats, cfg, 3);
    const leaderId = s.players[s.leaderIndex]!.id;
    const team = s.players.filter(p => p.id !== leaderId).slice(0, 2).map(p => p.id);
    const quest: QuestRecord = { leaderId, proposedTeam: team, teamVotes: {}, approved: false, questVotedBy: [] };
    s = { ...s, phase: 'TEAM_VOTE', currentProposal: team, quests: [quest] };
    expect(() => assignExcalibur(s, leaderId, 'p7')).toThrow();
    const firstTeamMember = team[0]!;
    const after = assignExcalibur(s, leaderId, firstTeamMember);
    expect(after.quests.at(-1)?.excaliburHolderId).toBe(firstTeamMember);
  });

  it('flipExcalibur toggles exactly one team member\'s quest vote', () => {
    const votes: Array<'success' | 'fail'> = ['success', 'success'];
    const flipped = flipExcalibur(votes, 0);
    expect(flipped).toEqual(['fail', 'success']);
  });
});
