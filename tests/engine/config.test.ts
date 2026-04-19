import { describe, it, expect } from 'vitest';
import { validateConfig, goodEvilSplit, teamSizeTable, requiresTwoFails } from '@/engine/config';
import type { GameConfig } from '@/engine/types';

const base = (over: Partial<GameConfig> = {}): GameConfig => ({
  playerCount: 5,
  roles: { merlin: true, percival: false, assassin: true, morgana: false, mordred: false, oberon: false },
  modules: { ladyOfTheLake: false, excalibur: false, sorcerer: false, lancelot: false },
  narration: { tts: true, language: 'en', beatTimerSeconds: 6, revealTimerSeconds: 10, hapticsOnly: false },
  ...over,
});

describe('goodEvilSplit', () => {
  it('returns canonical splits for 5..10', () => {
    expect(goodEvilSplit(5)).toEqual({ good: 3, evil: 2 });
    expect(goodEvilSplit(6)).toEqual({ good: 4, evil: 2 });
    expect(goodEvilSplit(7)).toEqual({ good: 4, evil: 3 });
    expect(goodEvilSplit(8)).toEqual({ good: 5, evil: 3 });
    expect(goodEvilSplit(9)).toEqual({ good: 6, evil: 3 });
    expect(goodEvilSplit(10)).toEqual({ good: 6, evil: 4 });
  });
});

describe('teamSizeTable', () => {
  it('matches the canonical Avalon team sizes', () => {
    expect(teamSizeTable(5)).toEqual([2, 3, 2, 3, 3]);
    expect(teamSizeTable(6)).toEqual([2, 3, 4, 3, 4]);
    expect(teamSizeTable(7)).toEqual([2, 3, 3, 4, 4]);
    expect(teamSizeTable(8)).toEqual([3, 4, 4, 5, 5]);
    expect(teamSizeTable(9)).toEqual([3, 4, 4, 5, 5]);
    expect(teamSizeTable(10)).toEqual([3, 4, 4, 5, 5]);
  });
});

describe('requiresTwoFails', () => {
  it('quest 4 at 7+ players requires 2 fails', () => {
    expect(requiresTwoFails(7, 4)).toBe(true);
    expect(requiresTwoFails(10, 4)).toBe(true);
    expect(requiresTwoFails(6, 4)).toBe(false);
    expect(requiresTwoFails(7, 3)).toBe(false);
  });
});

describe('validateConfig', () => {
  it('accepts a minimal 5-player config', () => {
    expect(validateConfig(base()).ok).toBe(true);
  });

  it('rejects Percival without Merlin', () => {
    const res = validateConfig(base({ roles: {
      merlin: false, percival: true, assassin: true, morgana: false, mordred: false, oberon: false,
    }}));
    expect(res.ok).toBe(false);
    expect(res.reasons.join(' ')).toMatch(/percival/i);
  });

  it('rejects more evil specials than evil slots', () => {
    const res = validateConfig(base({
      playerCount: 5,
      roles: { merlin: true, percival: false, assassin: true, morgana: true, mordred: true, oberon: true },
    }));
    expect(res.ok).toBe(false);
    expect(res.reasons.join(' ')).toMatch(/evil/i);
  });

  it('rejects Lancelot with fewer than 7 players', () => {
    const res = validateConfig(base({ playerCount: 6, modules: { ladyOfTheLake: false, excalibur: false, sorcerer: false, lancelot: true } }));
    expect(res.ok).toBe(false);
    expect(res.reasons.join(' ')).toMatch(/lancelot/i);
  });
});
