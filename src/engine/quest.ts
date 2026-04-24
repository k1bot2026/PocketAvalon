import type { GameState, PlayerId, QuestResult, QuestRecord } from './types';
import { requiresTwoFails } from './config';
import { allegianceOf } from './roles';
import { shouldEnterRecruitment } from './recruitment';
import { beginProposal } from './phases';

const currentQuest = (s: GameState): QuestRecord => {
  const q = s.quests[s.quests.length - 1];
  if (!q) throw new Error('no active quest');
  return q;
};

export function castQuestVote(s: GameState, playerId: PlayerId, vote: QuestResult): GameState {
  if (s.phase !== 'QUEST') throw new Error(`castQuestVote in phase ${s.phase}`);
  const q = currentQuest(s);
  if (!q.proposedTeam.includes(playerId)) throw new Error('not on the quest team');
  if (q.questVotedBy.includes(playerId)) throw new Error('already voted');
  const player = s.players.find(p => p.id === playerId);
  if (!player) throw new Error('unknown player');
  const isGood = allegianceOf(player.role, s.lancelotSwapped) === 'good';
  if (isGood && vote === 'fail') {
    throw new Error('good-aligned players cannot vote Fail');
  }
  if (player.role === 'brute' && vote === 'fail' && s.currentRound >= 4) {
    throw new Error('Brute cannot vote Fail on quest 4 or later');
  }
  if (player.role === 'lunatic' && vote === 'success') {
    throw new Error('Lunatic is compelled to vote Fail');
  }
  const votes = [...(q.questVotes ?? []), vote];
  const questVotedBy = [...q.questVotedBy, playerId];
  const updated: QuestRecord = { ...q, questVotes: votes, questVotedBy };
  return { ...s, quests: [...s.quests.slice(0, -1), updated] };
}

export function tallyQuest(s: GameState): GameState {
  if (s.phase !== 'QUEST') throw new Error(`tallyQuest in phase ${s.phase}`);
  const q = currentQuest(s);
  const questVotes = q.questVotes ?? [];
  if (q.questVotedBy.length !== q.proposedTeam.length) throw new Error('not all team members voted');
  const failCount = questVotes.filter(v => v === 'fail').length;
  const needsTwo = requiresTwoFails(s.config.playerCount, s.currentRound);
  const failed = needsTwo ? failCount >= 2 : failCount >= 1;
  const result: QuestResult = failed ? 'fail' : 'success';
  const resolvedQuest: QuestRecord = { ...q, result, failCount };
  const questResults = [...s.questResults];
  questResults[s.currentRound - 1] = result;

  const successes = questResults.filter(r => r === 'success').length;
  const fails = questResults.filter(r => r === 'fail').length;

  // Revealer: flip revealed=true on their second failed quest participation
  let players = s.players;
  if (failed) {
    const completedQuests = s.quests.slice(0, -1); // exclude current (being tallied)
    players = players.map(p => {
      if (p.role !== 'revealer' || !q.proposedTeam.includes(p.id)) return p;
      const priorRevealerFails = completedQuests.filter(
        cq => cq.result === 'fail' && cq.proposedTeam.includes(p.id),
      ).length;
      return priorRevealerFails >= 1 ? { ...p, revealed: true } : p;
    });
  }

  const nextState: GameState = {
    ...s,
    players,
    phase: 'QUEST_RESOLVED',
    quests: [...s.quests.slice(0, -1), resolvedQuest],
    questResults,
  };

  if (fails >= 3) return { ...nextState, phase: 'GAME_OVER', winner: 'evil' };
  if (successes >= 3) {
    const recruitPhase = shouldEnterRecruitment(nextState) ? 'RECRUITMENT' : 'ASSASSINATION';
    return { ...nextState, phase: recruitPhase };
  }
  return nextState;
}

export function advanceAfterQuest(s: GameState): GameState {
  if (s.phase !== 'QUEST_RESOLVED') throw new Error(`advanceAfterQuest in phase ${s.phase}`);
  if (s.config.modules.ladyOfTheLake && s.currentRound >= 2 && s.currentRound <= 4) {
    return { ...s, phase: 'LADY_OF_THE_LAKE' };
  }
  return rotateLeaderToNextRound(s);
}

export function rotateLeaderToNextRound(s: GameState): GameState {
  return beginProposal({
    ...s,
    currentRound: s.currentRound + 1,
    leaderIndex: (s.leaderIndex + 1) % s.players.length,
    rejectsThisRound: 0,
  });
}
