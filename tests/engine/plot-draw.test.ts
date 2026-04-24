import { describe, it, expect } from 'vitest';
import { startGame } from '@/engine/startGame';
import { beginProposal } from '@/engine/phases';
import { proposeTeam, confirmTeam, castTeamVote, tallyTeamVote } from '@/engine/voting';
import { rotateLeaderToNextRound } from '@/engine/quest';
import type { GameConfig, GameState } from '@/engine/types';

const CONFIG: GameConfig = {
  playerCount: 5,
  roles: { merlin: true, percival: false, assassin: true, morgana: false, mordred: false, oberon: false },
  modules: { ladyOfTheLake: false, excalibur: false, sorcerer: false, lancelot: false },
  narration: { tts: false, language: 'en', beatTimerSeconds: 3, revealTimerSeconds: 3, hapticsOnly: false },
};

const SEATS = Array.from({ length: 5 }, (_, i) => ({
  id: `p${i + 1}`,
  name: `Player ${i + 1}`,
  avatarColor: '#fff',
}));

// Helper: build a TEAM_VOTE state with all votes cast as 'reject'
function makeAllRejectState(seed = 1): GameState {
  let s = startGame(SEATS, CONFIG, seed) as GameState;
  s = beginProposal(s);
  const leaderId = s.players[s.leaderIndex]!.id;
  s = proposeTeam(s, leaderId, [SEATS[0]!.id, SEATS[1]!.id]);
  s = confirmTeam(s, leaderId);
  for (const p of s.players) s = castTeamVote(s, p.id, 'reject');
  return s;
}

describe('plot-card draw on every TEAM_PROPOSAL entry (fix: round-1-only bug)', () => {
  it('after a rejected team vote the new leader receives a card', () => {
    const before = makeAllRejectState();
    const newLeaderIdx = (before.leaderIndex + 1) % before.players.length;
    const cardsBefore = (before.players[newLeaderIdx]?.plotHand ?? []).length;
    const after = tallyTeamVote(before);
    expect(after.phase).toBe('TEAM_PROPOSAL');
    const cardsAfter = (after.players[after.leaderIndex]?.plotHand ?? []).length;
    expect(cardsAfter).toBe(cardsBefore + 1);
  });

  it('rotateLeaderToNextRound gives the new leader a card', () => {
    let s = startGame(SEATS, CONFIG, 1) as GameState;
    s = beginProposal(s); // draw round-1 card
    const nextLeaderIdx = (s.leaderIndex + 1) % s.players.length;
    const cardsBefore = (s.players[nextLeaderIdx]?.plotHand ?? []).length;
    const rotated = rotateLeaderToNextRound(s);
    expect(rotated.phase).toBe('TEAM_PROPOSAL');
    const cardsAfter = (rotated.players[rotated.leaderIndex]?.plotHand ?? []).length;
    expect(cardsAfter).toBe(cardsBefore + 1);
  });

  it('deck depletion: after 8 rotations the deck is empty and no more cards are drawn', () => {
    let s = startGame(SEATS, CONFIG, 1) as GameState;
    const deckSize = (s.plotDeck ?? []).length; // 8 for 5-player
    // Draw all cards via beginProposal + manual rotation
    for (let i = 0; i < deckSize; i++) {
      s = beginProposal(s);
      s = { ...s, leaderIndex: (s.leaderIndex + 1) % s.players.length };
    }
    expect((s.plotDeck ?? []).length).toBe(0);
    // One more draw — should be a no-op
    const totalCardsBefore = s.players.reduce((acc, p) => acc + (p.plotHand ?? []).length, 0);
    s = beginProposal(s);
    const totalCardsAfter = s.players.reduce((acc, p) => acc + (p.plotHand ?? []).length, 0);
    expect(totalCardsAfter).toBe(totalCardsBefore);
  });
});

describe('plot-card draw on beginProposal (Task 5.3)', () => {
  it('leader draws 1 card when beginProposal is called', () => {
    const init = startGame(SEATS, CONFIG, 42);
    const state = beginProposal(init);
    const leader = state.players[state.leaderIndex];
    expect(leader.plotHand ?? []).toHaveLength(1);
  });

  it('deck shrinks by 1 after draw', () => {
    const init = startGame(SEATS, CONFIG, 42);
    const deckBefore = (init.plotDeck ?? []).length;
    const state = beginProposal(init);
    expect((state.plotDeck ?? []).length).toBe(deckBefore - 1);
  });

  it('non-leader players still have empty plotHand', () => {
    const init = startGame(SEATS, CONFIG, 42);
    const state = beginProposal(init);
    const nonLeaders = state.players.filter((_, i) => i !== state.leaderIndex);
    for (const p of nonLeaders) {
      expect(p.plotHand ?? []).toHaveLength(0);
    }
  });

  it('empty deck is a no-op (no crash, no draw)', () => {
    const init = startGame(SEATS, CONFIG, 42);
    const emptyDeck = { ...init, plotDeck: [] };
    const state = beginProposal(emptyDeck);
    const leader = state.players[state.leaderIndex];
    expect(leader.plotHand ?? []).toHaveLength(0);
    expect(state.plotDeck ?? []).toHaveLength(0);
  });

  it('after 3 rounds each rotating leader has drawn 1 card', () => {
    const init = startGame(SEATS, CONFIG, 42);

    // Simulate 3 separate beginProposal calls with different leaders
    // Round 1
    const s1 = beginProposal(init);
    const leader1 = s1.players[s1.leaderIndex];
    expect(leader1.plotHand ?? []).toHaveLength(1);

    // Advance to next leader (rotate leaderIndex manually)
    const nextLeaderIndex = (s1.leaderIndex + 1) % s1.players.length;
    const s1rotated = { ...s1, leaderIndex: nextLeaderIndex };

    // Round 2
    const s2 = beginProposal(s1rotated);
    const leader2 = s2.players[s2.leaderIndex];
    expect(leader2.plotHand ?? []).toHaveLength(1);

    // Advance to next leader
    const nextLeaderIndex2 = (s2.leaderIndex + 1) % s2.players.length;
    const s2rotated = { ...s2, leaderIndex: nextLeaderIndex2 };

    // Round 3
    const s3 = beginProposal(s2rotated);
    const leader3 = s3.players[s3.leaderIndex];
    expect(leader3.plotHand ?? []).toHaveLength(1);

    // Deck has shrunk by 3
    expect((s3.plotDeck ?? []).length).toBe((init.plotDeck ?? []).length - 3);
  });
});
