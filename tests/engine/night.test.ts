import { describe, it, expect } from 'vitest';
import { buildNightBeats } from '@/engine/night';
import type { GameConfig, NightBeat } from '@/engine/types';

const cfg = (over: Partial<GameConfig> = {}): GameConfig => ({
  playerCount: 5,
  roles: { merlin: true, percival: false, assassin: true, morgana: false, mordred: false, oberon: false },
  modules: { ladyOfTheLake: false, excalibur: false, sorcerer: false, lancelot: false },
  narration: { tts: true, language: 'en', beatTimerSeconds: 6, revealTimerSeconds: 10, hapticsOnly: false },
  ...over,
});

describe('buildNightBeats', () => {
  it('minimal 5-player: all close, evil wake, identify, evil sleep, thumbs up, merlin wake, thumbs down, merlin sleep, all wake', () => {
    const beats = buildNightBeats(cfg());
    expect(beats).toEqual<NightBeat[]>([
      'NIGHT_ALL_CLOSE',
      'NIGHT_EVIL_WAKE',
      'NIGHT_EVIL_IDENTIFY',
      'NIGHT_EVIL_SLEEP',
      'NIGHT_THUMBS_UP',
      'NIGHT_MERLIN_WAKE',
      'NIGHT_THUMBS_DOWN',
      'NIGHT_MERLIN_SLEEP',
      'NIGHT_ALL_WAKE',
    ]);
  });

  it('omits Merlin beats when Merlin is disabled', () => {
    const beats = buildNightBeats(cfg({
      roles: { merlin: false, percival: false, assassin: true, morgana: false, mordred: false, oberon: false },
    }));
    expect(beats).not.toContain('NIGHT_MERLIN_WAKE');
    expect(beats).not.toContain('NIGHT_THUMBS_UP');
  });

  it('includes Percival beats when Percival enabled', () => {
    const beats = buildNightBeats(cfg({
      playerCount: 7,
      roles: { merlin: true, percival: true, assassin: true, morgana: true, mordred: false, oberon: false },
    }));
    expect(beats).toContain('NIGHT_PERCIVAL_CANDIDATES');
    expect(beats).toContain('NIGHT_PERCIVAL_WAKE');
    expect(beats).toContain('NIGHT_PERCIVAL_SLEEP');
  });

  it('includes Sorcerer beats when module enabled', () => {
    const beats = buildNightBeats(cfg({
      playerCount: 7,
      modules: { ladyOfTheLake: false, excalibur: false, sorcerer: true, lancelot: false },
    }));
    expect(beats).toContain('NIGHT_SORCERER_WAKE');
    expect(beats).toContain('NIGHT_SORCERER_SLEEP');
  });

  it('includes Lancelot beats when module enabled', () => {
    const beats = buildNightBeats(cfg({
      playerCount: 7,
      modules: { ladyOfTheLake: false, excalibur: false, sorcerer: false, lancelot: true },
    }));
    expect(beats).toContain('NIGHT_LANCELOT_WAKE');
    expect(beats).toContain('NIGHT_LANCELOT_SLEEP');
  });

  it('includes NIGHT_CLERIC_THUMB_CHECK when cleric role is enabled', () => {
    const beats = buildNightBeats(cfg({
      roles: { merlin: true, percival: false, assassin: true, morgana: false, mordred: false, oberon: false, cleric: true },
    }));
    expect(beats).toContain('NIGHT_CLERIC_THUMB_CHECK');
  });

  it('omits NIGHT_CLERIC_THUMB_CHECK when cleric is not enabled', () => {
    const beats = buildNightBeats(cfg());
    expect(beats).not.toContain('NIGHT_CLERIC_THUMB_CHECK');
  });
});
