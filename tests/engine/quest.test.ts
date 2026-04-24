import { describe, it, expect } from 'vitest';
import { startGame } from '@/engine/startGame';
import { beginProposal } from '@/engine/phases';
import { proposeTeam, confirmTeam, castTeamVote, tallyTeamVote } from '@/engine/voting';
import { castQuestVote, tallyQuest } from '@/engine/quest';
import { redactStateFor } from '@/net/host';
import type { GameConfig, GameState } from '@/engine/types';

const seats = Array.from({ length: 7 }, (_, i) => ({ id: `p${i+1}`, name: `P${i+1}`, avatarColor: '#aaa' }));
const cfg: GameConfig = {
  playerCount: 7,
  roles: { merlin: true, percival: false, assassin: true, morgana: false, mordred: false, oberon: false },
  modules: { ladyOfTheLake: false, excalibur: false, sorcerer: false, lancelot: false },
  narration: { tts: true, language: 'en', beatTimerSeconds: 6, revealTimerSeconds: 10, hapticsOnly: false },
};

const leaderId = (s: GameState) => s.players[s.leaderIndex]!.id;

function approveAnyTeam(s: GameState, teamIds: string[]): GameState {
  s = beginProposal(s);
  s = proposeTeam(s, leaderId(s), teamIds);
  s = confirmTeam(s, leaderId(s));
  for (const p of s.players) s = castTeamVote(s, p.id, 'approve');
  s = tallyTeamVote(s);
  return s;
}

describe('questVotedBy tracking (Task 2.4)', () => {
  it('questVotedBy is initialized as an empty array when quest starts', () => {
    let s = startGame(seats, cfg, 1);
    const teamIds = s.players.slice(0, 2).map(p => p.id);
    s = approveAnyTeam(s, teamIds);
    const q = s.quests.at(-1)!;
    expect(q.questVotedBy).toEqual([]);
  });

  it('castQuestVote records the voter in questVotedBy', () => {
    let s = startGame(seats, cfg, 1);
    const teamIds = s.players.slice(0, 2).map(p => p.id);
    s = approveAnyTeam(s, teamIds);
    const voter = teamIds[0]!;
    s = castQuestVote(s, voter, 'success');
    const q = s.quests.at(-1)!;
    expect(q.questVotedBy).toContain(voter);
  });

  it('castQuestVote throws if the same player votes twice', () => {
    let s = startGame(seats, cfg, 1);
    const teamIds = s.players.slice(0, 2).map(p => p.id);
    s = approveAnyTeam(s, teamIds);
    const goodVoter = teamIds.find(id => s.players.find(p => p.id === id)!.allegiance === 'good')!;
    s = castQuestVote(s, goodVoter, 'success');
    expect(() => castQuestVote(s, goodVoter, 'success')).toThrow('already voted');
  });

  it('redactStateFor strips questVotedBy from all quests', () => {
    let s = startGame(seats, cfg, 1);
    const teamIds = s.players.slice(0, 2).map(p => p.id);
    s = approveAnyTeam(s, teamIds);
    const goodVoter = teamIds.find(id => s.players.find(p => p.id === id)!.allegiance === 'good')!;
    s = castQuestVote(s, goodVoter, 'success');
    // Verify host state has questVotedBy
    expect(s.quests.at(-1)!.questVotedBy).toHaveLength(1);

    // Redacted state (as seen by any client) must not expose questVotedBy
    const redacted = redactStateFor(s, 'p1');
    for (const q of redacted.quests) {
      expect(q.questVotedBy).toBeUndefined();
    }
  });
});

describe('questVotedBy as source of truth (Task 2.5)', () => {
  it('teamAllVoted is false when questVotedBy.length < proposedTeam.length', () => {
    // 3-person team, only 2 have voted → tallyQuest should NOT auto-fire
    // We test this via the host: after 2 votes on a 3-person team, phase stays QUEST.
    // Set up a 7-player game so round 1 team size is 2, round 2 is 3.
    let s = startGame(seats, cfg, 1);
    // Round 2 has team size 3 for a 7-player game. Force to round 2 first.
    s = { ...s, currentRound: 2 };
    const teamIds = s.players.slice(0, 3).map(p => p.id);
    s = approveAnyTeam(s, teamIds);
    expect(s.phase).toBe('QUEST');

    // Cast 2 of 3 votes — tallyQuest must not have run yet
    const goodVoters = teamIds.filter(id => s.players.find(p => p.id === id)!.allegiance === 'good');
    s = castQuestVote(s, goodVoters[0]!, 'success');
    if (goodVoters[1]) {
      s = castQuestVote(s, goodVoters[1]!, 'success');
    }
    // Manually verify questVotedBy reflects the count, phase still QUEST
    expect(s.quests.at(-1)!.questVotedBy.length).toBeLessThan(3);
    expect(s.phase).toBe('QUEST');
  });

  it('tallyQuest throws if questVotedBy.length < proposedTeam.length', () => {
    let s = startGame(seats, cfg, 1);
    const teamIds = s.players.slice(0, 2).map(p => p.id);
    s = approveAnyTeam(s, teamIds);
    // Only one vote cast
    const goodVoter = teamIds.find(id => s.players.find(p => p.id === id)!.allegiance === 'good')!;
    s = castQuestVote(s, goodVoter, 'success');
    expect(() => tallyQuest(s)).toThrow('not all team members voted');
  });

  it('tallyQuest succeeds when questVotedBy.length === proposedTeam.length', () => {
    let s = startGame(seats, cfg, 1);
    const teamIds = s.players.slice(0, 2).map(p => p.id);
    s = approveAnyTeam(s, teamIds);
    for (const id of teamIds) {
      const player = s.players.find(p => p.id === id)!;
      s = castQuestVote(s, id, player.allegiance === 'evil' ? 'fail' : 'success');
    }
    expect(s.quests.at(-1)!.questVotedBy).toHaveLength(2);
    expect(() => tallyQuest(s)).not.toThrow();
    const result = tallyQuest(s);
    expect(result.phase).toBe('QUEST_RESOLVED');
  });

  it('tallyQuest uses questVotedBy (not questVotes) as the gating field', () => {
    // Craft a state where questVotedBy is full but questVotes is empty.
    // tallyQuest should treat it as all-voted (using questVotedBy.length).
    let s = startGame(seats, cfg, 1);
    const teamIds = s.players.slice(0, 2).map(p => p.id);
    s = approveAnyTeam(s, teamIds);
    // Directly inject a quest where questVotedBy is populated but questVotes is empty.
    const quest = s.quests.at(-1)!;
    const manipulated = { ...quest, questVotedBy: teamIds, questVotes: [] };
    s = { ...s, quests: [...s.quests.slice(0, -1), manipulated] };
    // If tallyQuest uses questVotedBy.length it will proceed; if it uses questVotes.length it will throw.
    expect(() => tallyQuest(s)).not.toThrow();
  });
});

describe('quest', () => {
  it('good-aligned players cannot vote Fail', () => {
    let s = startGame(seats, cfg, 1);
    const good = s.players.find(p => p.allegiance === 'good')!.id;
    const teamSize = 2;
    s = approveAnyTeam(s, s.players.slice(0, teamSize).map(p => p.id));
    const goodOnTeam = s.currentProposal.find(id => s.players.find(pp => pp.id === id)!.allegiance === 'good');
    if (goodOnTeam) {
      expect(() => castQuestVote(s, goodOnTeam, 'fail')).toThrow();
    }
    expect(() => castQuestVote(s, good, 'success')).not.toThrow();
  });

  it('quest 4 at 7 players requires 2 fails to fail', () => {
    let s = startGame(seats, cfg, 1);
    s = { ...s, currentRound: 4 };
    const teamIds = s.players.slice(0, 4).map(p => p.id);
    s = approveAnyTeam(s, teamIds);
    for (let i = 0; i < teamIds.length; i++) {
      s = castQuestVote(s, teamIds[i]!, i === 0 ? 'fail' : 'success');
    }
    s = tallyQuest(s);
    expect(s.quests.at(-1)?.result).toBe('success');
  });
});

describe('Lunatic role (Task 4.2)', () => {
  // Build a minimal 5-player state with a Lunatic on the quest team
  function mkLunaticState(): GameState {
    const basePlayers = [
      { id: 'merlin', name: 'Merlin', avatarColor: '#aaa', role: 'merlin' as const, allegiance: 'good' as const, disconnected: false, sittingOut: false },
      { id: 'lunatic', name: 'Lunatic', avatarColor: '#aaa', role: 'lunatic' as const, allegiance: 'evil' as const, disconnected: false, sittingOut: false },
      { id: 'servant', name: 'Servant', avatarColor: '#aaa', role: 'loyal-servant' as const, allegiance: 'good' as const, disconnected: false, sittingOut: false },
      { id: 'assassin', name: 'Assassin', avatarColor: '#aaa', role: 'assassin' as const, allegiance: 'evil' as const, disconnected: false, sittingOut: false },
      { id: 'servant2', name: 'Servant2', avatarColor: '#aaa', role: 'loyal-servant' as const, allegiance: 'good' as const, disconnected: false, sittingOut: false },
    ];
    const quest: import('@/engine/types').QuestRecord = {
      leaderId: 'merlin', proposedTeam: ['merlin', 'lunatic'],
      teamVotes: { merlin: 'approve', lunatic: 'approve', servant: 'approve', assassin: 'approve', servant2: 'approve' },
      approved: true,
      questVotedBy: [],
    };
    return {
      config: {
        playerCount: 5, roles: { merlin: true, percival: false, assassin: true, morgana: false, mordred: false, oberon: false, lunatic: true },
        modules: { ladyOfTheLake: false, excalibur: false, sorcerer: false, lancelot: false },
        narration: { tts: true, language: 'en', beatTimerSeconds: 6, revealTimerSeconds: 10, hapticsOnly: false },
      },
      players: basePlayers,
      leaderIndex: 0, phase: 'QUEST',
      nightBeatIndex: 0, nightBeats: [], currentRound: 1,
      currentProposal: ['merlin', 'lunatic'], rejectsThisRound: 0,
      questResults: [null, null, null, null, null],
      quests: [quest],
      ladyHistory: [], lancelotSwapped: false, lancelotDeck: [],
    };
  }

  it('Lunatic cannot vote Success', () => {
    const s = mkLunaticState();
    expect(() => castQuestVote(s, 'lunatic', 'success')).toThrow();
  });

  it('Lunatic can vote Fail', () => {
    const s = mkLunaticState();
    expect(() => castQuestVote(s, 'lunatic', 'fail')).not.toThrow();
  });

  it('non-Lunatic evil player can still vote Fail', () => {
    const s = {
      ...mkLunaticState(),
      quests: [{ ...mkLunaticState().quests[0]!, proposedTeam: ['merlin', 'assassin'], questVotedBy: [] }],
      currentProposal: ['merlin', 'assassin'],
    };
    expect(() => castQuestVote(s, 'assassin', 'fail')).not.toThrow();
  });
});

describe('Brute role (Task 4.3)', () => {
  function mkBruteState(round: number): GameState {
    const players = [
      { id: 'brute', name: 'Brute', avatarColor: '#aaa', role: 'brute' as const, allegiance: 'good' as const, disconnected: false, sittingOut: false },
      { id: 'servant', name: 'Servant', avatarColor: '#aaa', role: 'loyal-servant' as const, allegiance: 'good' as const, disconnected: false, sittingOut: false },
      { id: 'merlin', name: 'Merlin', avatarColor: '#aaa', role: 'merlin' as const, allegiance: 'good' as const, disconnected: false, sittingOut: false },
      { id: 'assassin', name: 'Assassin', avatarColor: '#aaa', role: 'assassin' as const, allegiance: 'evil' as const, disconnected: false, sittingOut: false },
      { id: 'minion', name: 'Minion', avatarColor: '#aaa', role: 'minion' as const, allegiance: 'evil' as const, disconnected: false, sittingOut: false },
    ];
    const quest: import('@/engine/types').QuestRecord = {
      leaderId: 'merlin', proposedTeam: ['brute', 'servant'],
      teamVotes: { brute: 'approve', servant: 'approve', merlin: 'approve', assassin: 'approve', minion: 'approve' },
      approved: true, questVotedBy: [],
    };
    return {
      config: {
        playerCount: 5, roles: { merlin: true, percival: false, assassin: true, morgana: false, mordred: false, oberon: false, brute: true },
        modules: { ladyOfTheLake: false, excalibur: false, sorcerer: false, lancelot: false },
        narration: { tts: true, language: 'en', beatTimerSeconds: 6, revealTimerSeconds: 10, hapticsOnly: false },
      },
      players, leaderIndex: 0, phase: 'QUEST',
      nightBeatIndex: 0, nightBeats: [], currentRound: round,
      currentProposal: ['brute', 'servant'], rejectsThisRound: 0,
      questResults: [null, null, null, null, null],
      quests: [quest],
      ladyHistory: [], lancelotSwapped: false, lancelotDeck: [],
    };
  }

  it('Brute CAN vote Fail on quest 3', () => {
    expect(() => castQuestVote(mkBruteState(3), 'brute', 'fail')).not.toThrow();
  });

  it('Brute CANNOT vote Fail on quest 4', () => {
    expect(() => castQuestVote(mkBruteState(4), 'brute', 'fail')).toThrow();
  });

  it('Brute CANNOT vote Fail on quest 5', () => {
    expect(() => castQuestVote(mkBruteState(5), 'brute', 'fail')).toThrow();
  });

  it('Brute can always vote Success', () => {
    expect(() => castQuestVote(mkBruteState(3), 'brute', 'success')).not.toThrow();
    expect(() => castQuestVote(mkBruteState(4), 'brute', 'success')).not.toThrow();
  });
});

describe('Revealer role (Task 4.4)', () => {
  function mkRevealerState(round: number, questResults: Array<'success' | 'fail' | null>): GameState {
    const players = [
      { id: 'revealer', name: 'Revealer', avatarColor: '#aaa', role: 'revealer' as const, allegiance: 'good' as const, disconnected: false, sittingOut: false },
      { id: 'servant', name: 'Servant', avatarColor: '#aaa', role: 'loyal-servant' as const, allegiance: 'good' as const, disconnected: false, sittingOut: false },
      { id: 'merlin', name: 'Merlin', avatarColor: '#aaa', role: 'merlin' as const, allegiance: 'good' as const, disconnected: false, sittingOut: false },
      { id: 'assassin', name: 'Assassin', avatarColor: '#aaa', role: 'assassin' as const, allegiance: 'evil' as const, disconnected: false, sittingOut: false },
      { id: 'minion', name: 'Minion', avatarColor: '#aaa', role: 'minion' as const, allegiance: 'evil' as const, disconnected: false, sittingOut: false },
    ];
    const quest: import('@/engine/types').QuestRecord = {
      leaderId: 'revealer', proposedTeam: ['revealer', 'assassin'],
      teamVotes: { revealer: 'approve', servant: 'approve', merlin: 'approve', assassin: 'approve', minion: 'approve' },
      approved: true, questVotedBy: ['revealer', 'assassin'], questVotes: ['success', 'fail'],
    };
    return {
      config: {
        playerCount: 5, roles: { merlin: true, percival: false, assassin: true, morgana: false, mordred: false, oberon: false, revealer: true },
        modules: { ladyOfTheLake: false, excalibur: false, sorcerer: false, lancelot: false },
        narration: { tts: true, language: 'en', beatTimerSeconds: 6, revealTimerSeconds: 10, hapticsOnly: false },
      },
      players, leaderIndex: 0, phase: 'QUEST',
      nightBeatIndex: 0, nightBeats: [], currentRound: round,
      currentProposal: ['revealer', 'assassin'], rejectsThisRound: 0,
      questResults,
      quests: [quest],
      ladyHistory: [], lancelotSwapped: false, lancelotDeck: [],
    };
  }

  it('Revealer is NOT flagged after first personal fail (no prior revealer-fail in quests)', () => {
    // No prior quests where Revealer was on a failing team
    const s = mkRevealerState(1, [null, null, null, null, null]);
    const result = tallyQuest(s);
    const revealer = result.players.find(p => p.id === 'revealer')!;
    expect(revealer.revealed).toBeFalsy();
  });

  it('Revealer IS flagged after second personal fail (one prior revealer-fail in quests history)', () => {
    // Add a prior completed quest where Revealer was on the team and it failed
    const base = mkRevealerState(2, ['fail', null, null, null, null]);
    const priorQuest: import('@/engine/types').QuestRecord = {
      leaderId: 'revealer', proposedTeam: ['revealer', 'servant'],
      teamVotes: {}, approved: true, questVotedBy: ['revealer', 'servant'],
      questVotes: ['success', 'fail'], result: 'fail', failCount: 1,
    };
    const s = { ...base, quests: [priorQuest, base.quests[0]!] };
    const result = tallyQuest(s);
    const revealer = result.players.find(p => p.id === 'revealer')!;
    expect(revealer.revealed).toBe(true);
  });

  it('non-Revealer on failed quest is not flagged', () => {
    const base = mkRevealerState(2, ['fail', null, null, null, null]);
    const priorQuest: import('@/engine/types').QuestRecord = {
      leaderId: 'revealer', proposedTeam: ['revealer', 'servant'],
      teamVotes: {}, approved: true, questVotedBy: ['revealer', 'servant'],
      questVotes: ['success', 'fail'], result: 'fail', failCount: 1,
    };
    const s = { ...base, quests: [priorQuest, base.quests[0]!] };
    const result = tallyQuest(s);
    const assassin = result.players.find(p => p.id === 'assassin')!;
    expect(assassin.revealed).toBeFalsy();
  });

  it('Revealer on a successful quest is not flagged even with one prior fail', () => {
    const base = mkRevealerState(2, ['fail', null, null, null, null]);
    const priorQuest: import('@/engine/types').QuestRecord = {
      leaderId: 'revealer', proposedTeam: ['revealer', 'servant'],
      teamVotes: {}, approved: true, questVotedBy: ['revealer', 'servant'],
      questVotes: ['success', 'fail'], result: 'fail', failCount: 1,
    };
    const successQuest: import('@/engine/types').QuestRecord = {
      ...base.quests[0]!, questVotes: ['success', 'success'],
    };
    const s = { ...base, quests: [priorQuest, successQuest] };
    const result = tallyQuest(s);
    const revealer = result.players.find(p => p.id === 'revealer')!;
    expect(revealer.revealed).toBeFalsy();
  });
});
