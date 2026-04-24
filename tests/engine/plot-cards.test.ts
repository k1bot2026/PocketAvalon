import { describe, it, expect } from 'vitest';
import { PLOT_CARD_CATALOG, PLOT_CARD_IDS } from '@/engine/plot-cards';

describe('plot-card catalog (Task 5.1)', () => {
  it('has exactly 9 entries', () => {
    expect(Object.keys(PLOT_CARD_CATALOG)).toHaveLength(9);
  });

  it('PLOT_CARD_IDS tuple has 9 entries', () => {
    expect(PLOT_CARD_IDS).toHaveLength(9);
  });

  it('4 cards are min-5 player', () => {
    const min5 = Object.values(PLOT_CARD_CATALOG).filter(c => c.minPlayers === 5);
    expect(min5).toHaveLength(4);
  });

  it('5 cards are min-7 player', () => {
    const min7 = Object.values(PLOT_CARD_CATALOG).filter(c => c.minPlayers === 7);
    expect(min7).toHaveLength(5);
  });

  it('every entry has id, title, rules, minPlayers, targetShape', () => {
    for (const [id, def] of Object.entries(PLOT_CARD_CATALOG)) {
      expect(def.id).toBe(id);
      expect(typeof def.title).toBe('string');
      expect(typeof def.rules).toBe('string');
      expect([5, 7]).toContain(def.minPlayers);
      expect(def.targetShape).toBeDefined();
    }
  });

  it('restore-your-honor has victim target', () => {
    const def = PLOT_CARD_CATALOG['restore-your-honor'];
    expect(def.targetShape).toHaveProperty('victim');
  });

  it('ambush has questVoterIndex target', () => {
    const def = PLOT_CARD_CATALOG['ambush'];
    expect(def.targetShape).toHaveProperty('questVoterIndex');
  });

  it('charge has empty target shape', () => {
    const def = PLOT_CARD_CATALOG['charge'];
    expect(def.targetShape).toEqual({});
  });

  it('lead-to-victory has empty target shape', () => {
    const def = PLOT_CARD_CATALOG['lead-to-victory'];
    expect(def.targetShape).toEqual({});
  });

  it('show-your-strength has audience target', () => {
    const def = PLOT_CARD_CATALOG['show-your-strength'];
    expect(def.targetShape).toHaveProperty('audience');
  });

  it('show-your-true-nature has recipient + audience targets', () => {
    const def = PLOT_CARD_CATALOG['show-your-true-nature'];
    expect(def.targetShape).toHaveProperty('recipient');
    expect(def.targetShape).toHaveProperty('audience');
  });

  it('the-king-returns has empty target shape', () => {
    const def = PLOT_CARD_CATALOG['the-king-returns'];
    expect(def.targetShape).toEqual({});
  });

  it('we-found-you has victim target', () => {
    const def = PLOT_CARD_CATALOG['we-found-you'];
    expect(def.targetShape).toHaveProperty('victim');
  });

  it('are-you-the-one has neighbor target', () => {
    const def = PLOT_CARD_CATALOG['are-you-the-one'];
    expect(def.targetShape).toHaveProperty('neighbor');
  });
});
