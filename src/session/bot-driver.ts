/**
 * Bot-driver: synthesizes actions for fake players so a single real host
 * can walk through a full game solo.
 *
 * Strategy: good-aligned bots always vote approve/success; evil-aligned bots
 * vote approve on team proposals but fail quests. The bot leader proposes the
 * first N non-leader seats; the bot assassin picks the first non-Merlin good
 * player; the bot Lady holder picks the first eligible seat.
 *
 * The driver is intentionally deterministic so the game terminates within a
 * few rounds — the goal is walk-through testing, not replay variety.
 */

import type { GameState, PlayerId } from '@/engine/types';
import type { ActionT } from '@/net/protocol';
import { PLOT_CARD_CATALOG, type PlotCardId } from '@/engine/plot-cards';
import { allegianceOf } from '@/engine/roles';
import { teamSizeTable } from '@/engine/config';

export const BOT_PREFIX = 'bot-';
export const isBot = (id: PlayerId): boolean => id.startsWith(BOT_PREFIX);

/**
 * Build a plot-play action for the given bot if they hold a card playable in
 * the current phase. Returns null if no card is playable.
 */
function maybePlotPlay(state: GameState, bot: { id: PlayerId }, phase: 'TEAM_PROPOSAL' | 'TEAM_VOTE' | 'QUEST_RESOLVED'): ActionT | null {
  const hand = state.players.find(p => p.id === bot.id)?.plotHand ?? [];
  if (hand.length === 0) return null;

  const others = state.players.filter(p => p.id !== bot.id && !p.disconnected);

  for (const cardId of hand) {
    const def = PLOT_CARD_CATALOG[cardId as PlotCardId];
    if (!def) continue;

    // Gate each card on its appropriate phase
    const validPhase = cardPhase(cardId as PlotCardId);
    if (validPhase !== phase) continue;

    const targets = buildTargets(cardId as PlotCardId, state, bot.id, others);
    if (targets === null) continue; // requirements not met

    return { type: 'plot-play', playerId: bot.id, cardId, targets };
  }
  return null;
}

// Maps each card to the phase in which the bot should play it.
function cardPhase(id: PlotCardId): 'TEAM_PROPOSAL' | 'TEAM_VOTE' | 'QUEST_RESOLVED' {
  switch (id) {
    case 'ambush':          return 'QUEST_RESOLVED';
    case 'the-king-returns': return 'TEAM_VOTE';
    default:                return 'TEAM_PROPOSAL';
  }
}

// Returns the targets Record for a card, or null if requirements aren't met.
function buildTargets(
  id: PlotCardId,
  state: GameState,
  casterId: PlayerId,
  others: typeof state.players,
): Record<string, string> | null {
  switch (id) {
    case 'charge':
    case 'lead-to-victory': {
      if (id === 'lead-to-victory' && state.players[state.leaderIndex]?.id === casterId) return null;
      return {};
    }

    case 'restore-your-honor': {
      const victim = others.find(p => (p.plotHand?.length ?? 0) > 0);
      if (!victim) return null;
      return { victim: victim.id };
    }

    case 'show-your-strength':
    case 'we-found-you': {
      const target = others[0];
      if (!target) return null;
      return id === 'show-your-strength' ? { audience: target.id } : { victim: target.id };
    }

    case 'are-you-the-one': {
      // Must be an adjacent neighbor — use next player in seat order.
      const myIdx = state.players.findIndex(p => p.id === casterId);
      const neighbor = state.players[(myIdx + 1) % state.players.length];
      if (!neighbor || neighbor.id === casterId || neighbor.disconnected) return null;
      return { neighbor: neighbor.id };
    }

    case 'show-your-true-nature': {
      if (others.length < 2) return null;
      return { recipient: others[0].id, audience: others[1].id };
    }

    case 'ambush': {
      const quest = state.quests[state.quests.length - 1];
      const voteCount = quest?.questVotes?.length ?? 0;
      if (voteCount === 0) return null;
      return { questVoterIndex: '0' };
    }

    case 'the-king-returns': {
      // Only valid after a team vote was approved.
      const quest = state.quests[state.quests.length - 1];
      if (!quest?.approved) return null;
      return {};
    }

    default:
      return null;
  }
}

/**
 * Returns the next bot action to dispatch, or null if no bot needs to act.
 * Call this after every state change; dispatch the returned action; loop.
 */
export function nextBotAction(state: GameState, myPlayerId: PlayerId): ActionT | null {
  switch (state.phase) {
    case 'ROLE_ASSIGNMENT': {
      // Confirmations are tracked inside the host and not visible in state,
      // so we just blast one confirm-role-reveal per bot; the host dedupes
      // via its `confirmations` Set.
      const bot = state.players.find(p => isBot(p.id));
      return bot ? { type: 'confirm-role-reveal', playerId: bot.id } : null;
    }

    case 'TEAM_PROPOSAL': {
      const leader = state.players[state.leaderIndex];

      // Any bot holding a TEAM_PROPOSAL-phase card gets to play it first.
      for (const bot of state.players.filter(p => isBot(p.id))) {
        const plotAction = maybePlotPlay(state, bot, 'TEAM_PROPOSAL');
        if (plotAction) return plotAction;
      }

      if (!leader || !isBot(leader.id)) return null;

      // If we've already proposed, confirm it; otherwise propose.
      if (state.currentProposal.length > 0) {
        return { type: 'confirm-team', playerId: leader.id };
      }
      const size = teamSizeTable(state.config.playerCount)[state.currentRound - 1];
      if (!size) return null;
      const team = state.players.filter(p => p.id !== leader.id).slice(0, size).map(p => p.id);
      return { type: 'propose-team', playerId: leader.id, team };
    }

    case 'TEAM_VOTE': {
      const currentQuest = state.quests[state.quests.length - 1];
      if (!currentQuest) return null;

      // Check for the-king-returns after all votes are in and quest was approved.
      const allVoted = Object.keys(currentQuest.teamVotes).length === state.players.length;
      if (allVoted && currentQuest.approved) {
        const botWithKing = state.players.find(
          p => isBot(p.id) && (p.plotHand ?? []).includes('the-king-returns'),
        );
        if (botWithKing) {
          const plotAction = maybePlotPlay(state, botWithKing, 'TEAM_VOTE');
          if (plotAction) return plotAction;
        }
      }

      const unvoted = state.players.find(
        p => isBot(p.id) && !(p.id in currentQuest.teamVotes),
      );
      if (!unvoted) return null;
      return { type: 'team-vote', playerId: unvoted.id, vote: 'approve' };
    }

    case 'QUEST': {
      const currentQuest = state.quests[state.quests.length - 1];
      if (!currentQuest) return null;
      const alreadyVoted = new Set(currentQuest.questVotedBy ?? []);
      const botOnTeam = currentQuest.proposedTeam
        .map(id => state.players.find(p => p.id === id))
        .find((p): p is NonNullable<typeof p> => !!p && isBot(p.id) && !alreadyVoted.has(p.id));
      if (!botOnTeam) return null;
      const allegiance = allegianceOf(botOnTeam.role, state.lancelotSwapped);
      return {
        type: 'quest-vote',
        playerId: botOnTeam.id,
        vote: allegiance === 'good' ? 'success' : 'fail',
      };
    }

    case 'QUEST_RESOLVED': {
      // Check for ambush card among bots.
      const botWithAmbush = state.players.find(
        p => isBot(p.id) && (p.plotHand ?? []).includes('ambush'),
      );
      if (botWithAmbush) {
        const plotAction = maybePlotPlay(state, botWithAmbush, 'QUEST_RESOLVED');
        if (plotAction) return plotAction;
      }
      // Auto-timer or Continue button handles resolve-continue; no bot action needed.
      return null;
    }

    case 'RECRUITMENT': {
      const assassin = state.players.find(p => p.role === 'assassin');
      if (!assassin || !isBot(assassin.id)) return null;
      // Bot assassin always guesses wrong (picks non-US good player) so good wins.
      const candidates = state.players.filter(
        p => p.allegiance === 'good' && p.role !== 'untrustworthy-servant',
      );
      const target = candidates[0];
      if (!target) return null;
      return { type: 'recruitment-guess', playerId: assassin.id, targetId: target.id };
    }

    case 'ASSASSINATION': {
      const assassin = state.players.find(p => p.role === 'assassin');
      if (!assassin || !isBot(assassin.id)) return null;
      const candidates = state.players.filter(
        p => p.id !== assassin.id && allegianceOf(p.role, state.lancelotSwapped) === 'good',
      );
      // Prefer a non-Merlin (so bot assassin usually misses → good wins for testing);
      // if only Merlin is available, bot picks Merlin (evil wins).
      const target = candidates.find(p => p.role !== 'merlin') ?? candidates[0];
      if (!target) return null;
      return { type: 'assassinate', playerId: assassin.id, targetId: target.id };
    }

    case 'LADY_OF_THE_LAKE': {
      const holderId = state.ladyHolderId;
      if (!holderId || !isBot(holderId)) return null;
      const excluded = new Set([...state.ladyHistory, holderId]);
      const target = state.players.find(p => !excluded.has(p.id));
      if (!target) return null;
      return { type: 'lady-pick', playerId: holderId, targetId: target.id };
    }

    default:
      void myPlayerId;
      return null;
  }
}

const FAKE_NAMES = ['Bedivere', 'Gawain', 'Kay', 'Tristan', 'Galahad', 'Yvain', 'Bors', 'Lamorak', 'Pelleas'];
const FAKE_COLORS = ['#7A1C1E', '#5AA068', '#4B6E9E', '#9A5AB0', '#C8944B', '#468E8E', '#D45E5E'];

let botIndex = 0;

export function generateBotSeat(): { id: PlayerId; name: string; avatarColor: string } {
  const n = botIndex++;
  const name = FAKE_NAMES[n % FAKE_NAMES.length] ?? `Bot ${n + 1}`;
  const color = FAKE_COLORS[n % FAKE_COLORS.length] ?? '#B8922E';
  return {
    id: `${BOT_PREFIX}${typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${n}`}`,
    name,
    avatarColor: color,
  };
}
