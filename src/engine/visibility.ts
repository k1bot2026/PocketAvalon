import type { Allegiance, NightBeat, Player, PlayerId } from './types';
import { allegianceOf } from './roles';

export function visibleOnBeat(
  beat: NightBeat,
  viewerId: PlayerId,
  players: Player[],
  lancelotSwapped: boolean,
): PlayerId[] {
  const viewer = players.find(p => p.id === viewerId);
  if (!viewer) return [];
  const othersEvil = players.filter(p => p.id !== viewerId && allegianceOf(p.role, lancelotSwapped) === 'evil');

  switch (beat) {
    case 'NIGHT_EVIL_IDENTIFY':
      if (viewer.role === 'oberon') return [];
      if (allegianceOf(viewer.role, lancelotSwapped) !== 'evil') return [];
      return othersEvil.filter(p => p.role !== 'oberon').map(p => p.id);

    case 'NIGHT_MERLIN_WAKE':
      if (viewer.role !== 'merlin') return [];
      return [
        ...othersEvil.filter(p => p.role !== 'mordred').map(p => p.id),
        // Untrustworthy Servant is good but appears evil to Merlin
        ...players.filter(p => p.id !== viewerId && p.role === 'untrustworthy-servant').map(p => p.id),
      ];

    case 'NIGHT_PERCIVAL_WAKE':
      if (viewer.role !== 'percival') return [];
      return players
        .filter(p => p.role === 'merlin' || p.role === 'morgana')
        .map(p => p.id);

    case 'NIGHT_SORCERER_WAKE':
      if (viewer.role !== 'sorcerer') return [];
      return othersEvil.filter(p => p.role !== 'oberon').map(p => p.id);

    case 'NIGHT_LANCELOT_WAKE':
      if (viewer.role !== 'lancelot-evil') return [];
      return players.filter(p => p.role === 'lancelot-good').map(p => p.id);

    default:
      return [];
  }
}

/**
 * Returns the Assassin's playerId for an Untrustworthy Servant viewer, or null
 * for any other player or if no Assassin is present.
 */
export function untrustworthyServantKnowsAssassin(
  viewerId: PlayerId,
  players: Player[],
): PlayerId | null {
  const viewer = players.find(p => p.id === viewerId);
  if (!viewer || viewer.role !== 'untrustworthy-servant') return null;
  return players.find(p => p.role === 'assassin')?.id ?? null;
}

/**
 * Returns the allegiance of the first leader for a Cleric viewer, or null
 * for any other player. Called during NIGHT_CLERIC_THUMB_CHECK beat.
 */
export function clericObservation(
  viewerId: PlayerId,
  players: Player[],
  firstLeaderId: PlayerId,
  lancelotSwapped: boolean,
): Allegiance | null {
  const viewer = players.find(p => p.id === viewerId);
  if (!viewer || viewer.role !== 'cleric') return null;
  const leader = players.find(p => p.id === firstLeaderId);
  if (!leader) return null;
  return allegianceOf(leader.role, lancelotSwapped);
}
