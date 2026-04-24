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
import { allegianceOf } from '@/engine/roles';
import { teamSizeTable } from '@/engine/config';

export const BOT_PREFIX = 'bot-';
export const isBot = (id: PlayerId): boolean => id.startsWith(BOT_PREFIX);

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
      // When the host player (myPlayerId) is handling this, the UI auto-timer
      // or Continue button will dispatch resolve-continue. This handler exists
      // so a scripted solo bot (if ever added) would advance as well — for
      // now, we return null and let the UI timer fire.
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
