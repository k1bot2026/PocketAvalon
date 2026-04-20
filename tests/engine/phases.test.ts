import { describe, it, expect } from 'vitest';
import { startGame } from '@/engine/startGame';
import { advanceNightBeat, beginProposal } from '@/engine/phases';
import type { GameConfig } from '@/engine/types';

const seats = Array.from({ length: 5 }, (_, i) => ({
  id: `p${i+1}`, name: `P${i+1}`, avatarColor: '#aaa',
}));

const cfg: GameConfig = {
  playerCount: 5,
  roles: { merlin: true, percival: false, assassin: true, morgana: false, mordred: false, oberon: false },
  modules: { ladyOfTheLake: false, excalibur: false, sorcerer: false, lancelot: false },
  narration: { tts: true, language: 'en', beatTimerSeconds: 6, revealTimerSeconds: 10, hapticsOnly: false },
};

describe('phase machine', () => {
  it('advanceNightBeat steps through each beat until all wake, then enters TEAM_PROPOSAL on beginProposal', () => {
    let s = startGame(seats, cfg, 1);
    s = { ...s, phase: 'NIGHT_PHASE', nightBeatIndex: 0 };
    const total = s.nightBeats.length;
    for (let i = 0; i < total - 1; i++) s = advanceNightBeat(s);
    expect(s.nightBeats[s.nightBeatIndex]).toBe('NIGHT_ALL_WAKE');

    s = beginProposal(s);
    expect(s.phase).toBe('TEAM_PROPOSAL');
  });

  it('advanceNightBeat is a no-op past the last beat', () => {
    let s = startGame(seats, cfg, 1);
    s = { ...s, phase: 'NIGHT_PHASE', nightBeatIndex: s.nightBeats.length - 1 };
    const after = advanceNightBeat(s);
    expect(after.nightBeatIndex).toBe(s.nightBeatIndex);
  });
});
