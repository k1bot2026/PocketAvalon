import { describe, it, expect } from 'vitest';
import { buildPlotDeck } from '@/engine/plot-cards';
import { startGame } from '@/engine/startGame';
import type { GameConfig } from '@/engine/types';

const BASE_CONFIG: GameConfig = {
  playerCount: 5,
  roles: { merlin: true, percival: false, assassin: true, morgana: false, mordred: false, oberon: false },
  modules: { ladyOfTheLake: false, excalibur: false, sorcerer: false, lancelot: false },
  narration: { tts: false, language: 'en', beatTimerSeconds: 3, revealTimerSeconds: 3, hapticsOnly: false },
};

const SEATS_5 = Array.from({ length: 5 }, (_, i) => ({
  id: `p${i + 1}`,
  name: `Player ${i + 1}`,
  avatarColor: '#fff',
}));

const SEATS_7 = Array.from({ length: 7 }, (_, i) => ({
  id: `p${i + 1}`,
  name: `Player ${i + 1}`,
  avatarColor: '#fff',
}));

describe('buildPlotDeck (Task 5.2)', () => {
  it('5-player deck has 8 cards (2 copies each of 4 min-5 cards)', () => {
    const deck = buildPlotDeck(5, 42);
    expect(deck).toHaveLength(8);
  });

  it('7-player deck has 18 cards (2 copies of all 9 cards)', () => {
    const deck = buildPlotDeck(7, 42);
    expect(deck).toHaveLength(18);
  });

  it('5-player deck contains only min-5 cards (2 of each)', () => {
    const deck = buildPlotDeck(5, 42);
    const counts = deck.reduce<Record<string, number>>((acc, id) => {
      acc[id] = (acc[id] ?? 0) + 1;
      return acc;
    }, {});
    for (const [, count] of Object.entries(counts)) {
      expect(count).toBe(2);
    }
    // Must not contain any min-7 cards
    expect(deck).not.toContain('show-your-true-nature');
    expect(deck).not.toContain('show-your-strength');
    expect(deck).not.toContain('the-king-returns');
    expect(deck).not.toContain('we-found-you');
    expect(deck).not.toContain('are-you-the-one');
  });

  it('7-player deck contains all 9 card types', () => {
    const deck = buildPlotDeck(7, 42);
    const ids = new Set(deck);
    expect(ids.size).toBe(9);
  });

  it('same seed produces identical shuffle', () => {
    expect(buildPlotDeck(5, 99)).toEqual(buildPlotDeck(5, 99));
    expect(buildPlotDeck(7, 99)).toEqual(buildPlotDeck(7, 99));
  });

  it('different seeds produce different shuffles (with high probability)', () => {
    const a = buildPlotDeck(7, 1);
    const b = buildPlotDeck(7, 2);
    expect(a).not.toEqual(b);
  });
});

describe('GameState plot fields after startGame (Task 5.2)', () => {
  it('state has plotDeck and plotDiscard arrays', () => {
    const state = startGame(SEATS_5, BASE_CONFIG, 42);
    expect(Array.isArray(state.plotDeck)).toBe(true);
    expect(Array.isArray(state.plotDiscard)).toBe(true);
    expect(state.plotDiscard).toHaveLength(0);
  });

  it('5-player game: plotDeck has 8 cards', () => {
    const state = startGame(SEATS_5, BASE_CONFIG, 42);
    expect(state.plotDeck).toHaveLength(8);
  });

  it('7-player game: plotDeck has 18 cards', () => {
    const config7: GameConfig = { ...BASE_CONFIG, playerCount: 7 };
    const state = startGame(SEATS_7, config7, 42);
    expect(state.plotDeck).toHaveLength(18);
  });

  it('each player starts with empty plotHand', () => {
    const state = startGame(SEATS_5, BASE_CONFIG, 42);
    for (const p of state.players) {
      expect(p.plotHand).toEqual([]);
    }
  });

  it('same seed → same plotDeck order', () => {
    const a = startGame(SEATS_5, BASE_CONFIG, 77);
    const b = startGame(SEATS_5, BASE_CONFIG, 77);
    expect(a.plotDeck).toEqual(b.plotDeck);
  });
});
