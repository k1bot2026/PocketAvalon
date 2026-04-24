import type { GameConfig } from './types';

export interface ValidationResult { ok: boolean; reasons: string[]; }

const SPLITS: Record<number, { good: number; evil: number }> = {
  5:  { good: 3, evil: 2 },
  6:  { good: 4, evil: 2 },
  7:  { good: 4, evil: 3 },
  8:  { good: 5, evil: 3 },
  9:  { good: 6, evil: 3 },
  10: { good: 6, evil: 4 },
};

const TEAMS: Record<number, number[]> = {
  5:  [2, 3, 2, 3, 3],
  6:  [2, 3, 4, 3, 4],
  7:  [2, 3, 3, 4, 4],
  8:  [3, 4, 4, 5, 5],
  9:  [3, 4, 4, 5, 5],
  10: [3, 4, 4, 5, 5],
};

export const goodEvilSplit = (n: number) => {
  const s = SPLITS[n];
  if (!s) throw new Error(`unsupported playerCount: ${n}`);
  return s;
};

export const teamSizeTable = (n: number) => {
  const t = TEAMS[n];
  if (!t) throw new Error(`unsupported playerCount: ${n}`);
  return t;
};

export const requiresTwoFails = (n: number, questNumber: number) =>
  n >= 7 && questNumber === 4;

export function validateConfig(c: GameConfig): ValidationResult {
  const reasons: string[] = [];
  if (!SPLITS[c.playerCount]) reasons.push(`playerCount ${c.playerCount} not supported`);
  const split = SPLITS[c.playerCount];

  if (c.roles.percival && !c.roles.merlin) reasons.push('Percival requires Merlin');

  if (split) {
    const evilSpecials = [
      c.roles.assassin, c.roles.morgana, c.roles.mordred, c.roles.oberon,
      c.roles.lunatic, c.roles.brute,
    ].filter(Boolean).length;
    if (evilSpecials > split.evil) reasons.push(`Too many evil specials (${evilSpecials}) for ${split.evil} evil slots`);

    const goodSpecials = [
      c.roles.merlin, c.roles.percival,
      c.roles.cleric, c.roles.revealer, c.roles.trickster, c.roles.troublemaker, c.roles['untrustworthy-servant'],
    ].filter(Boolean).length;
    if (goodSpecials > split.good) reasons.push(`Too many good specials (${goodSpecials}) for ${split.good} good slots`);
  }

  if (c.modules.lancelot && c.playerCount < 7) reasons.push('Lancelot module requires at least 7 players');
  if (c.modules.ladyOfTheLake && c.playerCount < 5) reasons.push('Lady of the Lake requires at least 5 players');
  if (c.modules.sorcerer && (c.playerCount < 6 || c.playerCount > 9)) reasons.push('Sorcerer module supports 6–9 players only');

  if (c.narration.beatTimerSeconds <= 0) reasons.push('beatTimerSeconds must be positive');
  if (c.narration.revealTimerSeconds <= 0) reasons.push('revealTimerSeconds must be positive');

  return { ok: reasons.length === 0, reasons };
}
