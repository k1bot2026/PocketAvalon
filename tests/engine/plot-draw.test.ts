import { describe, it, expect } from 'vitest';
import { startGame } from '@/engine/startGame';
import { beginProposal } from '@/engine/phases';
import type { GameConfig } from '@/engine/types';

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
