import { describe, it, expect } from 'vitest';
import { applyPlotEffect } from '@/engine/plot-effects';
import type { PlotPlayContext } from '@/engine/plot-effects';
import type { GameState, Player } from '@/engine/types';

function makePlayer(id: string, role: 'merlin' | 'assassin' | 'loyal-servant' | 'percival' | 'morgana' = 'loyal-servant', plotHand: string[] = []): Player {
  return {
    id,
    name: id,
    avatarColor: '#fff',
    role,
    allegiance: role === 'assassin' || role === 'morgana' ? 'evil' : 'good',
    disconnected: false,
    sittingOut: false,
    plotHand,
  };
}

function makeState(players: Player[], overrides: Partial<GameState> = {}): GameState {
  return {
    config: {
      playerCount: 5,
      roles: { merlin: true, percival: false, assassin: true, morgana: false, mordred: false, oberon: false },
      modules: { ladyOfTheLake: false, excalibur: false, sorcerer: false, lancelot: false },
      narration: { tts: false, language: 'en', beatTimerSeconds: 3, revealTimerSeconds: 3, hapticsOnly: false },
    },
    players,
    leaderIndex: 0,
    phase: 'TEAM_PROPOSAL',
    nightBeatIndex: 0,
    nightBeats: [],
    currentRound: 1,
    currentProposal: [],
    rejectsThisRound: 0,
    questResults: [null, null, null, null, null],
    quests: [],
    ladyHistory: [],
    lancelotSwapped: false,
    lancelotDeck: [],
    plotDeck: [],
    plotDiscard: [],
    ...overrides,
  };
}

function ctx(state: GameState, casterId: string, targets: Record<string, string>): PlotPlayContext {
  return { state, casterId, targets };
}

// ───── Task 5.6: restore-your-honor ─────

describe('restore-your-honor (Task 5.6)', () => {
  it('transfers a card from victim to caster', () => {
    const caster = makePlayer('p1', 'loyal-servant', []);
    const victim = makePlayer('p2', 'assassin', ['charge', 'ambush']);
    const state = makeState([caster, victim]);

    const result = applyPlotEffect('restore-your-honor', ctx(state, 'p1', { victim: 'p2' }));

    const newCaster = result.state.players.find(p => p.id === 'p1')!;
    const newVictim = result.state.players.find(p => p.id === 'p2')!;
    expect(newCaster.plotHand ?? []).toHaveLength(1);
    expect(newVictim.plotHand ?? []).toHaveLength(1);
    expect((newCaster.plotHand ?? []).length + (newVictim.plotHand ?? []).length).toBe(2);
  });

  it('throws if victim has no cards', () => {
    const caster = makePlayer('p1', 'loyal-servant', []);
    const victim = makePlayer('p2', 'assassin', []);
    const state = makeState([caster, victim]);

    expect(() =>
      applyPlotEffect('restore-your-honor', ctx(state, 'p1', { victim: 'p2' })),
    ).toThrow();
  });

  it('returns publicRevealed with cardId', () => {
    const caster = makePlayer('p1', 'loyal-servant', []);
    const victim = makePlayer('p2', 'assassin', ['charge']);
    const state = makeState([caster, victim]);

    const result = applyPlotEffect('restore-your-honor', ctx(state, 'p1', { victim: 'p2' }));
    expect(result.publicRevealed).toBeTruthy();
    expect(result.privatePayload).toBeNull();
  });
});

// ───── Task 5.7: lead-to-victory ─────

describe('lead-to-victory (Task 5.7)', () => {
  it('reassigns leaderIndex to caster and resets currentProposal', () => {
    const players = [
      makePlayer('p1'),
      makePlayer('p2'),
      makePlayer('p3'),
    ];
    const state = makeState(players, { leaderIndex: 2, currentProposal: ['p1', 'p2'] });

    const result = applyPlotEffect('lead-to-victory', ctx(state, 'p1', {}));

    expect(result.state.leaderIndex).toBe(0);
    expect(result.state.currentProposal).toEqual([]);
  });

  it('throws if caster is already leader', () => {
    const players = [makePlayer('p1'), makePlayer('p2')];
    const state = makeState(players, { leaderIndex: 0 });

    expect(() =>
      applyPlotEffect('lead-to-victory', ctx(state, 'p1', {})),
    ).toThrow();
  });

  it('returns publicRevealed and null privatePayload', () => {
    const players = [makePlayer('p1'), makePlayer('p2')];
    const state = makeState(players, { leaderIndex: 1 });

    const result = applyPlotEffect('lead-to-victory', ctx(state, 'p1', {}));
    expect(result.publicRevealed).toBeTruthy();
    expect(result.privatePayload).toBeNull();
  });
});
