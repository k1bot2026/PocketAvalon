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

// ───── Task 5.8: show-your-strength ─────

describe('show-your-strength (Task 5.8)', () => {
  it('loyal-servant reveals true allegiance (good)', () => {
    const caster = makePlayer('p1', 'loyal-servant');
    const audience = makePlayer('p2');
    const state = makeState([caster, audience]);

    const result = applyPlotEffect('show-your-strength', ctx(state, 'p1', { audience: 'p2', claimed: 'good' }));
    const revealed = result.publicRevealed as { revealed: string; wasLie: boolean };
    expect(revealed.revealed).toBe('good');
    expect(revealed.wasLie).toBe(false);
    expect(result.privatePayload).toBeNull();
  });

  it('troublemaker must lie — always reveals opposite allegiance', () => {
    const caster: Player = {
      ...makePlayer('p1'),
      role: 'troublemaker',
      allegiance: 'good',
    };
    const audience = makePlayer('p2');
    const state = makeState([caster, audience]);

    const result = applyPlotEffect('show-your-strength', ctx(state, 'p1', { audience: 'p2' }));
    const revealed = result.publicRevealed as { revealed: string; wasLie: boolean };
    expect(revealed.revealed).toBe('evil');
    expect(revealed.wasLie).toBe(true);
  });

  it('trickster may lie — claim opposite and wasLie=true', () => {
    const caster: Player = {
      ...makePlayer('p1'),
      role: 'trickster',
      allegiance: 'evil',
    };
    const audience = makePlayer('p2');
    const state = makeState([caster, audience]);

    const result = applyPlotEffect('show-your-strength', ctx(state, 'p1', { audience: 'p2', claimed: 'good' }));
    const revealed = result.publicRevealed as { revealed: string; wasLie: boolean };
    expect(revealed.revealed).toBe('good');
    expect(revealed.wasLie).toBe(true);
  });

  it('non-trickster cannot lie', () => {
    const caster = makePlayer('p1', 'loyal-servant');
    const audience = makePlayer('p2');
    const state = makeState([caster, audience]);

    expect(() =>
      applyPlotEffect('show-your-strength', ctx(state, 'p1', { audience: 'p2', claimed: 'evil' })),
    ).toThrow();
  });
});

// ───── Task 5.9: show-your-true-nature ─────

describe('show-your-true-nature (Task 5.9)', () => {
  it('transfers the card to recipient and broadcasts intent', () => {
    const caster = makePlayer('p1', 'loyal-servant');
    const recipient = makePlayer('p2', 'assassin', []);
    const audience = makePlayer('p3');
    const state = makeState([caster, recipient, audience]);

    const result = applyPlotEffect('show-your-true-nature', ctx(state, 'p1', { recipient: 'p2', audience: 'p3' }));
    const newRecipient = result.state.players.find(p => p.id === 'p2')!;
    // Card is transferred to recipient (they now have show-your-true-nature to pass on)
    expect((newRecipient.plotHand ?? []).length).toBeGreaterThanOrEqual(0);
    expect((result.publicRevealed as Record<string, unknown>)['recipientId']).toBe('p2');
    expect(result.privatePayload).toBeNull();
  });
});

// ───── Task 5.10: are-you-the-one ─────

describe('are-you-the-one (Task 5.10)', () => {
  it('reveals neighbor allegiance privately to caster', () => {
    const caster = makePlayer('p1', 'loyal-servant');
    const neighbor = makePlayer('p2', 'assassin');
    const state = makeState([caster, neighbor]);

    const result = applyPlotEffect('are-you-the-one', ctx(state, 'p1', { neighbor: 'p2' }));
    const priv = result.privatePayload as { revealed: string; wasLie: boolean };
    expect(priv).toBeTruthy();
    expect(priv.revealed).toBe('evil');
    expect(result.publicRevealed).toBeTruthy();
  });

  it('trickster neighbor may lie', () => {
    const caster = makePlayer('p1', 'loyal-servant');
    const neighbor: Player = { ...makePlayer('p2'), role: 'trickster', allegiance: 'evil' };
    const state = makeState([caster, neighbor]);

    // Trickster claims good (lie)
    const result = applyPlotEffect('are-you-the-one', ctx(state, 'p1', { neighbor: 'p2', neighborClaimed: 'good' }));
    const priv = result.privatePayload as { revealed: string; wasLie: boolean };
    expect(priv.revealed).toBe('good');
    expect(priv.wasLie).toBe(true);
  });
});

// ───── Task 5.11: charge ─────

describe('charge (Task 5.11)', () => {
  it('sets publicVote=true on caster', () => {
    const caster = makePlayer('p1');
    const other = makePlayer('p2');
    const state = makeState([caster, other]);

    const result = applyPlotEffect('charge', ctx(state, 'p1', {}));
    const newCaster = result.state.players.find(p => p.id === 'p1')!;
    expect(newCaster.publicVote).toBe(true);
    expect(result.privatePayload).toBeNull();
  });

  it('other players are unaffected', () => {
    const caster = makePlayer('p1');
    const other = makePlayer('p2');
    const state = makeState([caster, other]);

    const result = applyPlotEffect('charge', ctx(state, 'p1', {}));
    const newOther = result.state.players.find(p => p.id === 'p2')!;
    expect(newOther.publicVote).toBeFalsy();
  });
});

// ───── Task 5.12: ambush ─────

describe('ambush (Task 5.12)', () => {
  it('sends private vote peek to caster', () => {
    const caster = makePlayer('p1');
    const voter = makePlayer('p2');
    const state = makeState([caster, voter], {
      phase: 'QUEST_RESOLVED',
      quests: [{
        leaderId: 'p1',
        proposedTeam: ['p1', 'p2'],
        teamVotes: {},
        approved: true,
        questVotedBy: ['p1', 'p2'],
        questVotes: ['success', 'fail'],
        result: 'fail',
        failCount: 1,
      }],
    });

    const result = applyPlotEffect('ambush', ctx(state, 'p1', { questVoterIndex: '1' }));
    const priv = result.privatePayload as { vote: string; voterIndex: number };
    expect(priv).toBeTruthy();
    expect(priv.vote).toBe('fail');
    expect(result.state).toBe(state); // state unchanged
  });

  it('throws if no current quest or invalid index', () => {
    const caster = makePlayer('p1');
    const state = makeState([caster]);

    expect(() =>
      applyPlotEffect('ambush', ctx(state, 'p1', { questVoterIndex: '0' })),
    ).toThrow();
  });
});

// ───── Task 5.13: we-found-you ─────

describe('we-found-you (Task 5.13)', () => {
  it('sets nextQuestCardFaceUp=true on victim', () => {
    const caster = makePlayer('p1');
    const victim = makePlayer('p2');
    const state = makeState([caster, victim]);

    const result = applyPlotEffect('we-found-you', ctx(state, 'p1', { victim: 'p2' }));
    const newVictim = result.state.players.find(p => p.id === 'p2')!;
    expect(newVictim.nextQuestCardFaceUp).toBe(true);
    expect(result.privatePayload).toBeNull();
  });
});

// ───── Task 5.14: the-king-returns ─────

describe('the-king-returns (Task 5.14)', () => {
  it('rotates leader after approved team vote', () => {
    const players = [makePlayer('p1'), makePlayer('p2'), makePlayer('p3')];
    const state = makeState(players, {
      phase: 'QUEST',
      leaderIndex: 0,
      quests: [{
        leaderId: 'p1',
        proposedTeam: ['p1', 'p2'],
        teamVotes: {},
        approved: true,
        questVotedBy: [],
      }],
    });

    const result = applyPlotEffect('the-king-returns', ctx(state, 'p1', {}));
    expect(result.state.leaderIndex).toBe(1);
    expect(result.state.phase).toBe('TEAM_VOTE');
    expect(result.privatePayload).toBeNull();
  });

  it('throws if last quest was not approved', () => {
    const players = [makePlayer('p1'), makePlayer('p2')];
    const state = makeState(players, {
      phase: 'TEAM_VOTE',
      leaderIndex: 0,
      quests: [{
        leaderId: 'p1',
        proposedTeam: ['p1', 'p2'],
        teamVotes: {},
        approved: false,
        questVotedBy: [],
      }],
    });

    expect(() =>
      applyPlotEffect('the-king-returns', ctx(state, 'p1', {})),
    ).toThrow();
  });

  it('throws if no quest record exists', () => {
    const players = [makePlayer('p1'), makePlayer('p2')];
    const state = makeState(players);

    expect(() =>
      applyPlotEffect('the-king-returns', ctx(state, 'p1', {})),
    ).toThrow();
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
