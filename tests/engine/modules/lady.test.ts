import { describe, it, expect } from 'vitest';
import { startGame } from '@/engine/startGame';
import { pickWithLady } from '@/engine/modules/lady';
import type { GameConfig } from '@/engine/types';

const seats = Array.from({ length: 7 }, (_, i) => ({ id: `p${i+1}`, name: `P${i+1}`, avatarColor: '#aaa' }));
const cfg: GameConfig = {
  playerCount: 7,
  roles: { merlin: true, percival: false, assassin: true, morgana: false, mordred: false, oberon: false },
  modules: { ladyOfTheLake: true, excalibur: false, sorcerer: false, lancelot: false },
  narration: { tts: true, language: 'en', beatTimerSeconds: 6, revealTimerSeconds: 10, hapticsOnly: false },
};

describe('Lady of the Lake', () => {
  it('returns allegiance (not role) and passes the token', () => {
    let s = startGame(seats, cfg, 3);
    s = { ...s, phase: 'LADY_OF_THE_LAKE' };
    const holder = s.ladyHolderId!;
    const target = s.players.find(p => p.id !== holder)!.id;
    const { state, allegiance } = pickWithLady(s, holder, target);
    expect(['good', 'evil']).toContain(allegiance);
    expect(state.ladyHolderId).toBe(target);
    expect(state.ladyHistory).toContain(holder);
  });

  it('refuses to pick a previous holder', () => {
    let s = startGame(seats, cfg, 3);
    s = { ...s, phase: 'LADY_OF_THE_LAKE', ladyHistory: ['p2'] };
    expect(() => pickWithLady(s, s.ladyHolderId!, 'p2')).toThrow();
  });
});
