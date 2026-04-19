import type { GameState, PlayerId, Allegiance } from '../types';
import { allegianceOf } from '../roles';
import { rotateLeaderToNextRound } from '../quest';

export function pickWithLady(
  s: GameState,
  holderId: PlayerId,
  targetId: PlayerId,
): { state: GameState; allegiance: Allegiance } {
  if (s.phase !== 'LADY_OF_THE_LAKE') throw new Error(`pickWithLady in phase ${s.phase}`);
  if (s.ladyHolderId !== holderId) throw new Error('only the Lady token holder can act here');
  if (holderId === targetId) throw new Error('cannot pick yourself');
  if (s.ladyHistory.includes(targetId)) throw new Error('cannot pass back to a previous holder');
  const target = s.players.find(p => p.id === targetId);
  if (!target) throw new Error('unknown target');

  const allegiance = allegianceOf(target.role, s.lancelotSwapped);
  const nextHistory = [...s.ladyHistory, holderId];
  const advanced = rotateLeaderToNextRound({
    ...s,
    ladyHolderId: targetId,
    ladyHistory: nextHistory,
  });
  return { state: advanced, allegiance };
}
