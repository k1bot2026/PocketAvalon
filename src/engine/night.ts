import type { GameConfig, NightBeat } from './types';

export function buildNightBeats(c: GameConfig): NightBeat[] {
  const beats: NightBeat[] = ['NIGHT_ALL_CLOSE'];
  const hasEvil = c.roles.assassin || c.roles.morgana || c.roles.mordred || c.roles.oberon
    || c.modules.sorcerer || c.modules.lancelot || c.playerCount >= 5;

  if (hasEvil) {
    beats.push('NIGHT_EVIL_WAKE', 'NIGHT_EVIL_IDENTIFY', 'NIGHT_EVIL_SLEEP');
  }

  if (c.roles.merlin) {
    beats.push('NIGHT_THUMBS_UP', 'NIGHT_MERLIN_WAKE', 'NIGHT_THUMBS_DOWN', 'NIGHT_MERLIN_SLEEP');
  }

  if (c.roles.percival) {
    beats.push('NIGHT_PERCIVAL_CANDIDATES', 'NIGHT_PERCIVAL_WAKE', 'NIGHT_PERCIVAL_SLEEP');
  }

  if (c.modules.sorcerer) {
    beats.push('NIGHT_SORCERER_WAKE', 'NIGHT_SORCERER_SLEEP');
  }

  if (c.modules.lancelot) {
    beats.push('NIGHT_LANCELOT_WAKE', 'NIGHT_LANCELOT_SLEEP');
  }

  if (c.roles.cleric) {
    beats.push('NIGHT_CLERIC_THUMB_CHECK');
  }

  beats.push('NIGHT_ALL_WAKE');
  return beats;
}
