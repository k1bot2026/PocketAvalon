import { describe, it, expect } from 'vitest';
import { startGame } from '@/engine/startGame';
import { enterNightPhase, advanceNightBeat, beginProposal } from '@/engine/phases';
import { proposeTeam, confirmTeam, castTeamVote, tallyTeamVote } from '@/engine/voting';
import { castQuestVote, tallyQuest, advanceAfterQuest } from '@/engine/quest';
import { assassinate } from '@/engine/assassination';
import type { GameConfig, GameState } from '@/engine/types';

const seats = Array.from({ length: 5 }, (_, i) => ({ id: `p${i+1}`, name: `P${i+1}`, avatarColor: '#aaa' }));
const cfg: GameConfig = {
  playerCount: 5,
  roles: { merlin: true, percival: false, assassin: true, morgana: false, mordred: false, oberon: false },
  modules: { ladyOfTheLake: false, excalibur: false, sorcerer: false, lancelot: false },
  narration: { tts: true, language: 'en', beatTimerSeconds: 6, revealTimerSeconds: 10, hapticsOnly: false },
};

const leaderId = (s: GameState) => s.players[s.leaderIndex]!.id;

describe('engine smoke', () => {
  it('drives a full 5-player game end-to-end through assassination', () => {
    let s = startGame(seats, cfg, 11);
    s = enterNightPhase(s);
    while (s.nightBeats[s.nightBeatIndex] !== 'NIGHT_ALL_WAKE') s = advanceNightBeat(s);
    s = beginProposal(s);
    const sizes = [2, 3, 2, 3, 3];
    for (let round = 1; round <= 3; round++) {
      const size = sizes[round - 1]!;
      const team = s.players.slice(0, size).map(p => p.id);
      s = proposeTeam(s, leaderId(s), team);
      s = confirmTeam(s, leaderId(s));
      for (const p of s.players) s = castTeamVote(s, p.id, 'approve');
      s = tallyTeamVote(s);
      for (const id of s.quests.at(-1)!.proposedTeam) s = castQuestVote(s, id, 'success');
      s = tallyQuest(s);
      if (s.phase === 'ASSASSINATION') break;
      s = advanceAfterQuest(s);
    }
    expect(s.phase).toBe('ASSASSINATION');
    const assassin = s.players.find(p => p.role === 'assassin')!.id;
    const merlin = s.players.find(p => p.role === 'merlin')!.id;
    s = assassinate(s, assassin, merlin);
    expect(s.phase).toBe('GAME_OVER');
    expect(s.winner).toBe('evil');
  });
});
