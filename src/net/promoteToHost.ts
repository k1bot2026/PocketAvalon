import type { GameState, PlayerId } from '@/engine/types';
import { pickNewHost } from './migration';

export function shouldPromoteSelf(
  state: GameState,
  deadHostId: PlayerId,
  selfId: PlayerId,
): boolean {
  const chosen = pickNewHost(state, deadHostId);
  return chosen === selfId;
}
