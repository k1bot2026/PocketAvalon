import { describe, it, expect } from 'vitest';
import { useMagicToken, hasMagicTokenBeenUsed } from '@/engine/modules/sorcerer';
import type { GameState } from '@/engine/types';

const mk = (): GameState => ({
  config: { playerCount: 7, roles: { merlin: true, percival: false, assassin: true, morgana: false, mordred: false, oberon: false }, modules: { ladyOfTheLake: false, excalibur: false, sorcerer: true, lancelot: false }, narration: { tts: true, language: 'en', beatTimerSeconds: 6, revealTimerSeconds: 10, hapticsOnly: false } },
  players: [{ id: 'sorc', name: 'S', avatarColor: '#f00', role: 'sorcerer', allegiance: 'evil', disconnected: false, sittingOut: false }],
  leaderIndex: 0, phase: 'QUEST',
  nightBeatIndex: 0, nightBeats: [],
  currentRound: 2,
  currentProposal: ['sorc'],
  rejectsThisRound: 0,
  questResults: [null, null, null, null, null],
  quests: [{
    leaderId: 'sorc', proposedTeam: ['sorc'], teamVotes: {}, approved: true,
    questVotedBy: ['sorc'],
    questVotes: ['success'], result: 'success', failCount: 0,
  }],
  ladyHistory: [],
  lancelotSwapped: false, lancelotDeck: [],
});

describe('Sorcerer magic token', () => {
  it('flips the latest quest result exactly once per game', () => {
    const s = mk();
    const after = useMagicToken(s, 'sorc');
    expect(after.quests.at(-1)?.result).toBe('fail');
    expect(hasMagicTokenBeenUsed(after)).toBe(true);
  });

  it('refuses to fire twice', () => {
    const s = mk();
    const once = useMagicToken(s, 'sorc');
    expect(() => useMagicToken(once, 'sorc')).toThrow();
  });

  it('only the Sorcerer can fire', () => {
    const s = mk();
    expect(() => useMagicToken(s, 'nobody')).toThrow();
  });
});
