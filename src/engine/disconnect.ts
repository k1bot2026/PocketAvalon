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

export function autoFillTeamVote(state: GameState): GameState {
  if (state.phase !== 'TEAM_VOTE') return state;
  const quest = state.quests[state.quests.length - 1];
  if (!quest) return state;

  let teamVotes = quest.teamVotes;
  let changed = false;
  for (const p of state.players) {
    if (!p.disconnected) continue;
    if (teamVotes[p.id]) continue;
    if (!changed) teamVotes = { ...teamVotes };
    teamVotes[p.id] = 'reject';
    changed = true;
  }
  if (!changed) return state;

  const quests = state.quests.slice();
  quests[quests.length - 1] = { ...quest, teamVotes };
  return { ...state, quests };
}
