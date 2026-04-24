import type { GameState, PlayerId, QuestRecord } from './types';
import { teamSizeTable } from './config';
import { beginProposal } from './phases';

const leader = (s: GameState) => {
  const p = s.players[s.leaderIndex];
  if (!p) throw new Error('leader index out of range');
  return p;
};

const requireLeader = (s: GameState, playerId: PlayerId) => {
  if (leader(s).id !== playerId) {
    throw new Error('only the current leader can perform this action');
  }
};

const currentQuest = (s: GameState): QuestRecord => {
  const q = s.quests[s.quests.length - 1];
  if (!q) throw new Error('no active quest');
  return q;
};

export function proposeTeam(s: GameState, playerId: PlayerId, team: PlayerId[]): GameState {
  if (s.phase !== 'TEAM_PROPOSAL') throw new Error(`proposeTeam in phase ${s.phase}`);
  requireLeader(s, playerId);
  const sizes = teamSizeTable(s.config.playerCount);
  const required = sizes[s.currentRound - 1];
  if (required == null) throw new Error(`invalid round ${s.currentRound}`);
  if (team.length !== required) throw new Error(`team must have ${required} players`);
  const valid = new Set(s.players.map(p => p.id));
  if (!team.every(id => valid.has(id))) throw new Error('team contains unknown player');
  return { ...s, currentProposal: [...team] };
}

export function confirmTeam(s: GameState, playerId: PlayerId): GameState {
  if (s.phase !== 'TEAM_PROPOSAL') throw new Error(`confirmTeam in phase ${s.phase}`);
  requireLeader(s, playerId);
  if (s.currentProposal.length === 0) throw new Error('no team proposed');

  const quest: QuestRecord = {
    leaderId: leader(s).id,
    proposedTeam: s.currentProposal,
    teamVotes: {},
    approved: false,
    questVotedBy: [],
  };
  return { ...s, phase: 'TEAM_VOTE', quests: [...s.quests, quest] };
}

export function castTeamVote(s: GameState, playerId: PlayerId, vote: 'approve' | 'reject'): GameState {
  if (s.phase !== 'TEAM_VOTE') throw new Error(`castTeamVote in phase ${s.phase}`);
  const q = currentQuest(s);
  if (q.teamVotes[playerId]) throw new Error('already voted');
  const updated: QuestRecord = { ...q, teamVotes: { ...q.teamVotes, [playerId]: vote } };
  return { ...s, quests: [...s.quests.slice(0, -1), updated] };
}

export function tallyTeamVote(s: GameState): GameState {
  if (s.phase !== 'TEAM_VOTE') throw new Error(`tallyTeamVote in phase ${s.phase}`);
  const q = currentQuest(s);
  const total = Object.values(q.teamVotes).length;
  if (total !== s.players.length) throw new Error('not all players have voted');
  const approvals = Object.values(q.teamVotes).filter(v => v === 'approve').length;
  const approved = approvals > total / 2;

  if (approved) {
    const updated: QuestRecord = { ...q, approved: true };
    return { ...s, phase: 'QUEST', quests: [...s.quests.slice(0, -1), updated], rejectsThisRound: 0 };
  }

  const rejects = s.rejectsThisRound + 1;
  if (rejects >= 5) {
    return { ...s, phase: 'GAME_OVER', winner: 'evil' };
  }
  return beginProposal({
    ...s,
    rejectsThisRound: rejects,
    leaderIndex: (s.leaderIndex + 1) % s.players.length,
  });
}
