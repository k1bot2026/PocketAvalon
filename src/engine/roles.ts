import type { GameConfig, Role, Allegiance } from './types';
import { goodEvilSplit } from './config';

export function allegianceOf(role: Role, swapped: boolean): Allegiance {
  switch (role) {
    case 'merlin':
    case 'percival':
    case 'loyal-servant':
      return 'good';
    case 'assassin':
    case 'morgana':
    case 'mordred':
    case 'oberon':
    case 'minion':
    case 'sorcerer':
      return 'evil';
    case 'lancelot-good':
      return swapped ? 'evil' : 'good';
    case 'lancelot-evil':
      return swapped ? 'good' : 'evil';
  }
}

export function buildRoleDeck(c: GameConfig): Role[] {
  const { good, evil } = goodEvilSplit(c.playerCount);
  const deck: Role[] = [];

  if (c.roles.merlin) deck.push('merlin');
  if (c.roles.percival) deck.push('percival');
  if (c.modules.lancelot) deck.push('lancelot-good');

  if (c.roles.assassin) deck.push('assassin');
  if (c.roles.morgana) deck.push('morgana');
  if (c.roles.mordred) deck.push('mordred');
  if (c.roles.oberon) deck.push('oberon');
  if (c.modules.sorcerer) deck.push('sorcerer');
  if (c.modules.lancelot) deck.push('lancelot-evil');

  const goodSoFar = deck.filter(r => allegianceOf(r, false) === 'good').length;
  const evilSoFar = deck.filter(r => allegianceOf(r, false) === 'evil').length;
  for (let i = 0; i < good - goodSoFar; i++) deck.push('loyal-servant');
  for (let i = 0; i < evil - evilSoFar; i++) deck.push('minion');

  if (deck.length !== c.playerCount) {
    throw new Error(`role deck (${deck.length}) does not match playerCount ${c.playerCount}`);
  }
  return deck;
}
