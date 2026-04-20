import type { GameState, PlayerId } from './types';

export function setDisconnected(state: GameState, playerId: PlayerId): GameState {
  const idx = state.players.findIndex(p => p.id === playerId);
  if (idx === -1) return state;
  if (state.players[idx]!.disconnected) return state;

  const players = state.players.map((p, i) =>
    i === idx ? { ...p, disconnected: true } : p,
  );
  return { ...state, players };
}

export function setReconnected(state: GameState, playerId: PlayerId): GameState {
  const idx = state.players.findIndex(p => p.id === playerId);
  if (idx === -1) return state;
  if (!state.players[idx]!.disconnected) return state;
  const players = state.players.map((p, i) =>
    i === idx ? { ...p, disconnected: false } : p,
  );
  return { ...state, players };
}
