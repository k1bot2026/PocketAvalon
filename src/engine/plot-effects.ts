import type { Allegiance, GameState, PlayerId } from './types';
import type { PlotCardId } from './plot-cards';
import { resolveClaimedAllegiance, troublemakerReveal } from './reveal';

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

function effectAmbush({ state, casterId, targets }: PlotPlayContext): PlotPlayResult {
  const indexStr = targets['questVoterIndex'];
  if (indexStr === undefined) throw new Error('ambush: missing questVoterIndex target');
  const index = parseInt(indexStr, 10);
  const quest = state.quests[state.quests.length - 1];
  if (!quest || !quest.questVotes || quest.questVotes.length === 0) {
    throw new Error('ambush: no quest votes available');
  }
  const vote = quest.questVotes[index];
  if (vote === undefined) throw new Error(`ambush: questVoterIndex ${index} out of range`);
  return {
    state,
    publicRevealed: { cardId: 'ambush', casterId },
    privatePayload: { vote, voterIndex: index },
  };
}

function effectCharge({ state, casterId }: PlotPlayContext): PlotPlayResult {
  const players = state.players.map(p =>
    p.id === casterId ? { ...p, publicVote: true } : p,
  );
  return {
    state: { ...state, players },
    publicRevealed: { cardId: 'charge', casterId },
    privatePayload: null,
  };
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

function effectShowYourTrueNature({ state, casterId, targets }: PlotPlayContext): PlotPlayResult {
  const recipientId = targets['recipient'];
  const audienceId = targets['audience'];
  if (!recipientId || !audienceId) throw new Error('show-your-true-nature: missing recipient or audience');
  const recipient = state.players.find(p => p.id === recipientId);
  if (!recipient) throw new Error('show-your-true-nature: recipient not found');
  // Transfer card to recipient — they'll reveal to audience via follow-up UI
  const players = state.players.map(p =>
    p.id === recipientId
      ? { ...p, plotHand: [...(p.plotHand ?? []), 'show-your-true-nature'] }
      : p,
  );
  return {
    state: { ...state, players },
    publicRevealed: {
      cardId: 'show-your-true-nature',
      casterId,
      recipientId,
      audienceId,
    },
    privatePayload: null,
  };
}

function effectShowYourStrength({ state, casterId, targets }: PlotPlayContext): PlotPlayResult {
  const audienceId = targets['audience'];
  if (!audienceId) throw new Error('show-your-strength: missing audience target');
  const caster = state.players.find(p => p.id === casterId);
  if (!caster) throw new Error('show-your-strength: caster not found');

  let revealResult;
  if (caster.role === 'troublemaker') {
    revealResult = troublemakerReveal(caster, state.lancelotSwapped);
  } else {
    const claimed = (targets['claimed'] ?? caster.allegiance) as Allegiance;
    revealResult = resolveClaimedAllegiance(caster, claimed, state.lancelotSwapped);
  }

  return {
    state,
    publicRevealed: {
      cardId: 'show-your-strength',
      casterId,
      audienceId,
      revealed: revealResult.revealed,
      wasLie: revealResult.wasLie,
    },
    privatePayload: null,
  };
}

function effectTheKingReturns({ state, casterId }: PlotPlayContext): PlotPlayResult {
  const quest = state.quests[state.quests.length - 1];
  if (!quest || !quest.approved) {
    throw new Error('the-king-returns: no approved team vote to flip');
  }
  const nextLeaderIndex = (state.leaderIndex + 1) % state.players.length;
  return {
    state: {
      ...state,
      phase: 'TEAM_VOTE',
      leaderIndex: nextLeaderIndex,
      quests: state.quests.slice(0, -1),
    },
    publicRevealed: { cardId: 'the-king-returns', casterId, newLeaderIndex: nextLeaderIndex },
    privatePayload: null,
  };
}

function effectWeFoundYou({ state, casterId, targets }: PlotPlayContext): PlotPlayResult {
  const victimId = targets['victim'];
  if (!victimId) throw new Error('we-found-you: missing victim target');
  const players = state.players.map(p =>
    p.id === victimId ? { ...p, nextQuestCardFaceUp: true } : p,
  );
  return {
    state: { ...state, players },
    publicRevealed: { cardId: 'we-found-you', casterId, victimId },
    privatePayload: null,
  };
}

function effectAreYouTheOne({ state, casterId, targets }: PlotPlayContext): PlotPlayResult {
  const neighborId = targets['neighbor'];
  if (!neighborId) throw new Error('are-you-the-one: missing neighbor target');
  const neighbor = state.players.find(p => p.id === neighborId);
  if (!neighbor) throw new Error('are-you-the-one: neighbor not found');

  let revealResult;
  if (neighbor.role === 'troublemaker') {
    revealResult = troublemakerReveal(neighbor, state.lancelotSwapped);
  } else {
    const claimed = (targets['neighborClaimed'] ?? neighbor.allegiance) as Allegiance;
    revealResult = resolveClaimedAllegiance(neighbor, claimed, state.lancelotSwapped);
  }

  return {
    state,
    publicRevealed: { cardId: 'are-you-the-one', casterId, neighborId },
    privatePayload: { revealed: revealResult.revealed, wasLie: revealResult.wasLie, neighborId },
  };
}
