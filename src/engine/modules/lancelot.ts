import type { GameState } from '../types';

export function drawLancelotCard(s: GameState): GameState {
  if (!s.config.modules.lancelot) return s;
  if (s.lancelotDeck.length === 0) return s;
  const [top, ...rest] = s.lancelotDeck;
  if (!top) return s;
  const swapped = top.kind === 'swap' ? !s.lancelotSwapped : s.lancelotSwapped;
  return { ...s, lancelotDeck: rest, lancelotSwapped: swapped };
}

export function shouldDrawThisRound(round: number): boolean {
  return round === 2 || round === 3 || round === 5;
}
