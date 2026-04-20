import { describe, it, expect } from 'vitest';
import { buildRoleDeck, allegianceOf } from '@/engine/roles';
import type { GameConfig, Role } from '@/engine/types';

const cfg = (over: Partial<GameConfig> = {}): GameConfig => ({
  playerCount: 5,
  roles: { merlin: true, percival: false, assassin: true, morgana: false, mordred: false, oberon: false },
  modules: { ladyOfTheLake: false, excalibur: false, sorcerer: false, lancelot: false },
  narration: { tts: true, language: 'en', beatTimerSeconds: 6, revealTimerSeconds: 10, hapticsOnly: false },
  ...over,
});

describe('buildRoleDeck', () => {
  it('5-player minimal has Merlin + Assassin + 3 loyal/minions at correct split', () => {
    const deck = buildRoleDeck(cfg());
    expect(deck).toHaveLength(5);
    expect(deck).toContain<Role>('merlin');
    expect(deck).toContain<Role>('assassin');
    const good = deck.filter(r => allegianceOf(r, false) === 'good').length;
    const evil = deck.filter(r => allegianceOf(r, false) === 'evil').length;
    expect({ good, evil }).toEqual({ good: 3, evil: 2 });
  });

  it('10-player maximum with all evil specials', () => {
    const deck = buildRoleDeck(cfg({
      playerCount: 10,
      roles: { merlin: true, percival: true, assassin: true, morgana: true, mordred: true, oberon: true },
    }));
    expect(deck).toHaveLength(10);
    const evil = deck.filter(r => allegianceOf(r, false) === 'evil').length;
    expect(evil).toBe(4);
    ['merlin', 'percival', 'assassin', 'morgana', 'mordred', 'oberon'].forEach(r =>
      expect(deck).toContain(r as Role),
    );
  });

  it('Lancelot module adds loyal + evil Lancelot and uses up one good + one evil slot', () => {
    const deck = buildRoleDeck(cfg({
      playerCount: 7,
      modules: { ladyOfTheLake: false, excalibur: false, sorcerer: false, lancelot: true },
    }));
    expect(deck).toContain<Role>('lancelot-good');
    expect(deck).toContain<Role>('lancelot-evil');
    expect(deck).toHaveLength(7);
  });

  it('allegianceOf handles Lancelot swap state', () => {
    expect(allegianceOf('lancelot-good', false)).toBe('good');
    expect(allegianceOf('lancelot-good', true)).toBe('evil');
    expect(allegianceOf('lancelot-evil', false)).toBe('evil');
    expect(allegianceOf('lancelot-evil', true)).toBe('good');
  });
});
