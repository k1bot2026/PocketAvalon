import { describe, it, expect } from 'vitest';
import { drawLancelotCard } from '@/engine/modules/lancelot';
import type { GameState } from '@/engine/types';

const mkState = (deck: GameState['lancelotDeck']): GameState => ({
  config: { playerCount: 7, roles: { merlin: true, percival: false, assassin: true, morgana: false, mordred: false, oberon: false }, modules: { ladyOfTheLake: false, excalibur: false, sorcerer: false, lancelot: true }, narration: { tts: true, language: 'en', beatTimerSeconds: 6, revealTimerSeconds: 10, hapticsOnly: false } },
  players: [],
  leaderIndex: 0, phase: 'TEAM_PROPOSAL',
  nightBeatIndex: 0, nightBeats: [],
  currentRound: 2, currentProposal: [], rejectsThisRound: 0,
  questResults: [null, null, null, null, null],
  quests: [],
  ladyHistory: [],
  lancelotSwapped: false,
  lancelotDeck: deck,
});

describe('Lancelot swap deck', () => {
  it('consumes one card and flips swapped when card is swap', () => {
    const s = mkState([{ kind: 'swap' }, { kind: 'no-swap' }]);
    const after = drawLancelotCard(s);
    expect(after.lancelotDeck).toHaveLength(1);
    expect(after.lancelotSwapped).toBe(true);
  });

  it('no-swap card does not change swapped flag', () => {
    const s = mkState([{ kind: 'no-swap' }, { kind: 'swap' }]);
    const after = drawLancelotCard(s);
    expect(after.lancelotSwapped).toBe(false);
  });
});
