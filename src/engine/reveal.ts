import type { Allegiance, Player } from './types';
import { allegianceOf } from './roles';

export interface RevealResult {
  revealed: Allegiance;
  wasLie: boolean;
}

/**
 * Resolves what allegiance a player shows during a loyalty-reveal action.
 * Trickster may claim either allegiance; all other roles must claim their true allegiance.
 */
export function resolveClaimedAllegiance(
  player: Player,
  claimed: Allegiance,
  lancelotSwapped: boolean,
): RevealResult {
  const actual = allegianceOf(player.role, lancelotSwapped);
  if (player.role !== 'trickster' && claimed !== actual) {
    throw new Error(`${player.role} cannot claim ${claimed} (actual: ${actual})`);
  }
  return { revealed: claimed, wasLie: claimed !== actual };
}
