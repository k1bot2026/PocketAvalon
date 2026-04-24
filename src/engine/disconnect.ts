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

export function kickPlayer(state: GameState, kickerId: PlayerId, targetId: PlayerId): GameState {
  const leader = state.players[state.leaderIndex];
  if (!leader || leader.id !== kickerId) {
    throw new Error('only the leader may kick a player');
  }
  const target = state.players.find(p => p.id === targetId);
  if (!target) throw new Error('target not in game');
  if (target.id === leader.id) throw new Error('cannot kick the leader');

  // Idempotent on the disconnected flag: setDisconnected is already no-op when already disconnected.
  return setDisconnected(state, targetId);
}

export function autoFillQuestVote(state: GameState): GameState {
  if (state.phase !== 'QUEST') return state;
  const quest = state.quests[state.quests.length - 1];
  if (!quest) return state;
  if (!quest.questVotes) return state;

  const onTeamDisconnected = quest.proposedTeam
    .map(id => state.players.find(p => p.id === id))
    .filter((p): p is NonNullable<typeof p> => !!p && p.disconnected && !quest.questVotedBy.includes(p.id));

  if (onTeamDisconnected.length === 0) return state;

  const votesToAdd: ('success' | 'fail')[] = onTeamDisconnected.map(p =>
    p.allegiance === 'evil' ? 'fail' : 'success',
  );

  const newVotes = [...quest.questVotes, ...votesToAdd];
  const newQuestVotedBy = [...quest.questVotedBy, ...onTeamDisconnected.map(p => p.id)];
  const quests = state.quests.slice();
  quests[quests.length - 1] = { ...quest, questVotes: newVotes, questVotedBy: newQuestVotedBy };
  return { ...state, quests };
}
