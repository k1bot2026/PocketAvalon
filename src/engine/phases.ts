import type { GameState } from './types';

export function advanceNightBeat(s: GameState): GameState {
  if (s.phase !== 'NIGHT_PHASE') return s;
  const next = Math.min(s.nightBeatIndex + 1, s.nightBeats.length - 1);
  return { ...s, nightBeatIndex: next };
}

export function enterNightPhase(s: GameState): GameState {
  return { ...s, phase: 'NIGHT_PHASE', nightBeatIndex: 0 };
}

export function beginProposal(s: GameState): GameState {
  return { ...s, phase: 'TEAM_PROPOSAL', currentProposal: [] };
}
