import type { GameState } from './types';
import type { PlotCardId } from './plot-cards';

export function advanceNightBeat(s: GameState): GameState {
  if (s.phase !== 'NIGHT_PHASE') return s;
  const next = Math.min(s.nightBeatIndex + 1, s.nightBeats.length - 1);
  return { ...s, nightBeatIndex: next };
}

export function enterNightPhase(s: GameState): GameState {
  return { ...s, phase: 'NIGHT_PHASE', nightBeatIndex: 0 };
}

export function beginProposal(s: GameState): GameState {
  const deck = s.plotDeck ?? [];
  if (deck.length === 0) {
    return { ...s, phase: 'TEAM_PROPOSAL', currentProposal: [] };
  }
  const [drawn, ...rest] = deck as [PlotCardId, ...PlotCardId[]];
  const players = s.players.map((p, i) =>
    i === s.leaderIndex
      ? { ...p, plotHand: [...(p.plotHand ?? []), drawn] }
      : p,
  );
  return { ...s, phase: 'TEAM_PROPOSAL', currentProposal: [], plotDeck: rest, players };
}
