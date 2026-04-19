import type { GameState, PlayerId, QuestResult, QuestRecord } from '../types';

export function hasMagicTokenBeenUsed(s: GameState): boolean {
  return !!s.magicTokenUsed;
}

export function useMagicToken(s: GameState, actorId: PlayerId): GameState {
  if (s.magicTokenUsed) throw new Error('magic token already used');
  const actor = s.players.find(p => p.id === actorId);
  if (!actor || actor.role !== 'sorcerer') throw new Error('only the Sorcerer can fire the magic token');
  const q = s.quests[s.quests.length - 1];
  if (!q || !q.result) throw new Error('no resolved quest to flip');
  if (!q.proposedTeam.includes(actorId)) throw new Error('Sorcerer must be on the quest');
  const flipped: QuestResult = q.result === 'success' ? 'fail' : 'success';
  const updated: QuestRecord = { ...q, result: flipped };
  const newResults = [...s.questResults];
  newResults[s.currentRound - 1] = flipped;
  return { ...s, magicTokenUsed: true, quests: [...s.quests.slice(0, -1), updated], questResults: newResults };
}
