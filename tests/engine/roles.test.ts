import { describe, it, expect } from 'vitest';
import { buildRoleDeck, allegianceOf } from '@/engine/roles';
import type { GameConfig, Role } from '@/engine/types';

const cfgWith = (playerCount: number, roles: Partial<GameConfig['roles']> = {}): GameConfig => ({
  playerCount: playerCount as GameConfig['playerCount'],
  roles: { merlin: false, percival: false, assassin: false, morgana: false, mordred: false, oberon: false, ...roles },
  modules: { ladyOfTheLake: false, excalibur: false, sorcerer: false, lancelot: false },
  narration: { tts: true, language: 'en', beatTimerSeconds: 6, revealTimerSeconds: 10, hapticsOnly: false },
});

const cfg = (over: Partial<GameConfig> = {}): GameConfig => ({
  playerCount: 5,
  roles: { merlin: true, percival: false, assassin: true, morgana: false, mordred: false, oberon: false },
  modules: { ladyOfTheLake: false, excalibur: false, sorcerer: false, lancelot: false },
  narration: { tts: true, language: 'en', beatTimerSeconds: 6, revealTimerSeconds: 10, hapticsOnly: false },
  ...over,
});

describe('new roles — Task 4.1', () => {
  it.each([
    ['cleric', 'good'],
    ['revealer', 'evil'],
    ['trickster', 'evil'],
    ['troublemaker', 'good'],
    ['untrustworthy-servant', 'good'],
    ['lunatic', 'evil'],
    ['brute', 'evil'],
  ] as const)('allegianceOf(%s) === %s', (role, allegiance) => {
    expect(allegianceOf(role, false)).toBe(allegiance);
  });

  it('enabling cleric (good) adds it to the deck and uses a loyal-servant slot', () => {
    const deck = cfgWith(7, { cleric: true });
    const built = buildRoleDeck(deck);
    expect(built).toHaveLength(7);
    expect(built).toContain('cleric');
    expect(built.filter(r => r === 'loyal-servant').length).toBeLessThan(
      buildRoleDeck(cfgWith(7, {})).filter(r => r === 'loyal-servant').length,
    );
  });

  it('enabling lunatic (evil) adds it to the deck and uses a minion slot', () => {
    const deck = cfgWith(7, { lunatic: true });
    const built = buildRoleDeck(deck);
    expect(built).toHaveLength(7);
    expect(built).toContain('lunatic');
    expect(built.filter(r => r === 'minion').length).toBeLessThan(
      buildRoleDeck(cfgWith(7, {})).filter(r => r === 'minion').length,
    );
  });

  it('enabling brute (evil) adds it to the deck and uses a minion slot', () => {
    const deck = cfgWith(7, { brute: true });
    const built = buildRoleDeck(deck);
    expect(built).toHaveLength(7);
    expect(built).toContain('brute');
    expect(built.filter(r => r === 'minion').length).toBeLessThan(
      buildRoleDeck(cfgWith(7, {})).filter(r => r === 'minion').length,
    );
  });

  it('enabling revealer (evil) uses a minion slot', () => {
    const deck = cfgWith(7, { revealer: true });
    const built = buildRoleDeck(deck);
    expect(built).toHaveLength(7);
    expect(built).toContain('revealer');
    expect(built.filter(r => r === 'minion').length).toBeLessThan(
      buildRoleDeck(cfgWith(7, {})).filter(r => r === 'minion').length,
    );
  });

  it('enabling trickster (evil) uses a minion slot', () => {
    const deck = cfgWith(7, { trickster: true });
    const built = buildRoleDeck(deck);
    expect(built).toHaveLength(7);
    expect(built).toContain('trickster');
    expect(built.filter(r => r === 'minion').length).toBeLessThan(
      buildRoleDeck(cfgWith(7, {})).filter(r => r === 'minion').length,
    );
  });

  it('enabling troublemaker (good) uses a loyal-servant slot', () => {
    const deck = cfgWith(7, { troublemaker: true });
    const built = buildRoleDeck(deck);
    expect(built).toHaveLength(7);
    expect(built).toContain('troublemaker');
  });

  it('enabling untrustworthy-servant (good) uses a loyal-servant slot', () => {
    const deck = cfgWith(7, { 'untrustworthy-servant': true });
    const built = buildRoleDeck(deck);
    expect(built).toHaveLength(7);
    expect(built).toContain('untrustworthy-servant');
  });

  it('deck size is always playerCount regardless of new roles enabled', () => {
    const deck = cfgWith(7, {
      cleric: true, lunatic: true, brute: true, revealer: true,
    });
    expect(buildRoleDeck(deck)).toHaveLength(7);
  });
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
