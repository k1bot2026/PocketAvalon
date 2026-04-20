import type { GameState, PlayerId, QuestResult, QuestRecord } from '../types';

export function assignExcalibur(s: GameState, leaderId: PlayerId, holderId: PlayerId): GameState {
  const q = s.quests[s.quests.length - 1];
  if (!q) throw new Error('no active quest');
  if (q.leaderId !== leaderId) throw new Error('only the current leader assigns Excalibur');
  if (!q.proposedTeam.includes(holderId)) throw new Error('Excalibur must go to a team member');
  if (q.leaderId === holderId) throw new Error('leader cannot hold Excalibur');
  const updated: QuestRecord = { ...q, excaliburHolderId: holderId };
  return { ...s, quests: [...s.quests.slice(0, -1), updated] };
}

export function flipExcalibur(votes: QuestResult[], index: number): QuestResult[] {
  if (index < 0 || index >= votes.length) throw new Error('invalid flip index');
  const next = [...votes];
  next[index] = next[index] === 'success' ? 'fail' : 'success';
  return next;
}
