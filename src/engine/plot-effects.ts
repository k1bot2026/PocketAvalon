import type { GameState, PlayerId } from './types';
import type { PlotCardId } from './plot-cards';

export interface PlotPlayContext {
  state: GameState;
  casterId: PlayerId;
  targets: Record<string, string>;
}

export interface PlotPlayResult {
  state: GameState;
  /** Broadcast payload — sent to all players. */
  publicRevealed: unknown;
  /** Private payload — sent only to the caster (e.g. Ambush peek). null = no private message. */
  privatePayload: unknown | null;
}

export function applyPlotEffect(cardId: PlotCardId, ctx: PlotPlayContext): PlotPlayResult {
  switch (cardId) {
    case 'restore-your-honor': return effectRestoreYourHonor(ctx);
    case 'ambush': return effectAmbush(ctx);
    case 'charge': return effectCharge(ctx);
    case 'lead-to-victory': return effectLeadToVictory(ctx);
    case 'show-your-true-nature': return effectShowYourTrueNature(ctx);
    case 'show-your-strength': return effectShowYourStrength(ctx);
    case 'the-king-returns': return effectTheKingReturns(ctx);
    case 'we-found-you': return effectWeFoundYou(ctx);
    case 'are-you-the-one': return effectAreYouTheOne(ctx);
  }
}

function effectRestoreYourHonor({ state, casterId, targets }: PlotPlayContext): PlotPlayResult {
  const victimId = targets['victim'];
  if (!victimId) throw new Error('restore-your-honor: missing victim target');
  const victim = state.players.find(p => p.id === victimId);
  if (!victim || (victim.plotHand ?? []).length === 0) {
    throw new Error('restore-your-honor: victim has no cards to transfer');
  }
  const transferred = victim.plotHand![0]!;
  const players = state.players.map(p => {
    if (p.id === victimId) return { ...p, plotHand: (p.plotHand ?? []).slice(1) };
    if (p.id === casterId) return { ...p, plotHand: [...(p.plotHand ?? []), transferred] };
    return p;
  });
  return {
    state: { ...state, players },
    publicRevealed: { cardId: 'restore-your-honor', casterId, victimId, transferred },
    privatePayload: null,
  };
}

function effectAmbush(_ctx: PlotPlayContext): PlotPlayResult {
  throw new Error('ambush: not yet implemented');
}

function effectCharge(_ctx: PlotPlayContext): PlotPlayResult {
  throw new Error('charge: not yet implemented');
}

function effectLeadToVictory({ state, casterId }: PlotPlayContext): PlotPlayResult {
  const casterIndex = state.players.findIndex(p => p.id === casterId);
  if (casterIndex === -1) throw new Error('lead-to-victory: caster not found');
  if (casterIndex === state.leaderIndex) throw new Error('lead-to-victory: caster is already leader');
  return {
    state: { ...state, leaderIndex: casterIndex, currentProposal: [] },
    publicRevealed: { cardId: 'lead-to-victory', casterId, newLeaderIndex: casterIndex },
    privatePayload: null,
  };
}

function effectShowYourTrueNature(_ctx: PlotPlayContext): PlotPlayResult {
  throw new Error('show-your-true-nature: not yet implemented');
}

function effectShowYourStrength(_ctx: PlotPlayContext): PlotPlayResult {
  throw new Error('show-your-strength: not yet implemented');
}

function effectTheKingReturns(_ctx: PlotPlayContext): PlotPlayResult {
  throw new Error('the-king-returns: not yet implemented');
}

function effectWeFoundYou(_ctx: PlotPlayContext): PlotPlayResult {
  throw new Error('we-found-you: not yet implemented');
}

function effectAreYouTheOne(_ctx: PlotPlayContext): PlotPlayResult {
  throw new Error('are-you-the-one: not yet implemented');
}
