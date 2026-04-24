import type { GameConfig, GameState, Player, PlayerId, NightBeat } from '@/engine/types';
import { startGame, type SeatInfo } from '@/engine/startGame';
import { enterNightPhase, advanceNightBeat, beginProposal } from '@/engine/phases';
import { PLOT_CARD_CATALOG, type PlotCardId } from '@/engine/plot-cards';
import { applyPlotEffect } from '@/engine/plot-effects';
import {
  proposeTeam, confirmTeam, castTeamVote, tallyTeamVote,
} from '@/engine/voting';
import { castQuestVote, tallyQuest, advanceAfterQuest } from '@/engine/quest';
import { assassinate } from '@/engine/assassination';
import { resolveRecruitment } from '@/engine/recruitment';
import { tallyCompanionQuest } from '@/engine/companion';
import { pickWithLady } from '@/engine/modules/lady';
import { assignExcalibur } from '@/engine/modules/excalibur';
import { useMagicToken as spendMagicToken } from '@/engine/modules/sorcerer';
import { drawLancelotCard, shouldDrawThisRound } from '@/engine/modules/lancelot';
import { setDisconnected, setReconnected, kickPlayer, autoFillTeamVote, autoFillQuestVote } from '@/engine/disconnect';
import { visibleOnBeat, untrustworthyServantKnowsAssassin } from '@/engine/visibility';
import { createDisconnectGrace } from './disconnect-grace';
import type { ActionT, ClientMessageT, HostMessageT } from './protocol';

export interface PrivatePayload {
  role: string;
  observations: Array<{ beat: string; playerIds: string[] }>;
  canFail?: boolean;
  isLadyHolder?: boolean;
  isExcaliburHolder?: boolean;
  isSorcerer?: boolean;
  /** PlayerId of the Assassin — only set for untrustworthy-servant players. */
  knownAssassinId?: string;
}

export interface HostOptions {
  seats: SeatInfo[];
  config: GameConfig;
  seed: number;
  sendClient: (playerId: PlayerId, msg: HostMessageT) => void;
  sendPrivate: (playerId: PlayerId, payload: PrivatePayload) => void;
  sendSnapshot: (playerId: PlayerId, state: GameState) => void;
  sendRejectTo?: (playerId: PlayerId, reason: string) => void;
  onStateChange?: (state: GameState) => void;
  /** If provided, skips startGame and uses this as the host's authoritative state.
   *  Used by promoteSession() for host-migration. */
  initialState?: GameState;
}

export interface Host {
  getState: () => GameState;
  applyClientAction: (msg: ClientMessageT) => void;
  applyLocalAction: (action: ActionT) => void;
}

export function createHost(opts: HostOptions): Host {
  let state: GameState = opts.initialState ?? startGame(opts.seats, opts.config, opts.seed);
  const confirmations = new Set<PlayerId>();

  const reject = (playerId: PlayerId, reason: string) => {
    opts.sendRejectTo?.(playerId, reason);
  };

  const broadcast = () => {
    for (const p of state.players) {
      opts.sendClient(p.id, { type: 'state', state: redactStateFor(state, p.id) });
    }
    // snapshot full state to leader for host migration
    const leader = state.players[state.leaderIndex];
    if (leader) opts.sendSnapshot(leader.id, state);
    opts.onStateChange?.(state);
  };

  const grace = createDisconnectGrace((_playerId) => {
    state = autoFillQuestVote(state);
    if (teamAllVoted(state) && state.phase === 'QUEST') {
      state = tallyQuest(state);
    }
    broadcast();
  });

  const fanoutRoleReveal = () => {
    for (const p of state.players) {
      const knownAssassinId = untrustworthyServantKnowsAssassin(p.id, state.players) ?? undefined;
      opts.sendPrivate(p.id, { role: p.role, observations: [], knownAssassinId });
    }
  };

  const fanoutPrivate = () => {
    const beat = state.nightBeats[state.nightBeatIndex];
    if (!beat) return;
    for (const p of state.players) {
      const observations = beat
        ? [{ beat, playerIds: visibleOnBeat(beat, p.id, state.players, state.lancelotSwapped) }]
        : [];
      const knownAssassinId = untrustworthyServantKnowsAssassin(p.id, state.players) ?? undefined;
      opts.sendPrivate(p.id, {
        role: p.role,
        observations,
        isLadyHolder: state.ladyHolderId === p.id,
        isSorcerer: p.role === 'sorcerer',
        knownAssassinId,
      });
    }
  };

  const runAction = (action: ActionT, senderPlayerId: PlayerId) => {
    try {
      switch (action.type) {
        case 'confirm-role-reveal': {
          confirmations.add(action.playerId);
          if (confirmations.size >= state.players.length && state.phase === 'ROLE_ASSIGNMENT') {
            state = enterNightPhase(state);
            fanoutPrivate();
          }
          break;
        }
        case 'advance-night-beat': {
          state = advanceNightBeat(state);
          fanoutPrivate();
          if (state.nightBeats[state.nightBeatIndex] === ('NIGHT_ALL_WAKE' satisfies NightBeat)) {
            state = state.config.mode === 'companion'
              ? { ...state, phase: 'COMPANION_GAME' }
              : beginProposal(state);
          }
          break;
        }
        case 'propose-team':
          state = proposeTeam(state, action.playerId, action.team);
          break;
        case 'confirm-team':
          state = confirmTeam(state, action.playerId);
          break;
        case 'team-vote':
          state = castTeamVote(state, action.playerId, action.vote);
          // Hold in TEAM_VOTE with all votes collected so the UI can display
          // the reveal for a few seconds; resolve-continue triggers the tally.
          break;
        case 'quest-vote':
          state = castQuestVote(state, action.playerId, action.vote);
          if (teamAllVoted(state)) {
            state = tallyQuest(state);
            // Hold on QUEST_RESOLVED so players can see the outcome. The UI
            // dispatches `resolve-continue` (via button or auto-timer) to
            // advance to the next round or assassination.
          }
          break;
        case 'resolve-continue':
          if (state.phase === 'TEAM_VOTE' && allPlayersVoted(state)) {
            state = tallyTeamVote(state);
          } else if (state.phase === 'QUEST_RESOLVED') {
            if (state.config.modules.lancelot && shouldDrawThisRound(state.currentRound)) {
              state = drawLancelotCard(state);
            }
            state = advanceAfterQuest(state);
          }
          break;
        case 'assign-excalibur':
          state = assignExcalibur(state, action.playerId, action.holderId);
          break;
        case 'lady-pick': {
          const { state: next } = pickWithLady(state, action.playerId, action.targetId);
          state = next;
          break;
        }
        case 'use-magic-token':
          state = spendMagicToken(state, action.playerId);
          break;
        case 'assassinate':
          state = assassinate(state, action.playerId, action.targetId);
          break;
        case 'recruitment-guess':
          state = resolveRecruitment(state, action.playerId, action.targetId);
          break;
        case 'companion-quest-tally': {
          const hostPlayer = opts.seats[0];
          if (!hostPlayer || senderPlayerId !== hostPlayer.id) {
            reject(senderPlayerId, 'only the host may tally companion quests');
            return;
          }
          state = tallyCompanionQuest(state, action.result);
          break;
        }
        case 'pause':
          state = { ...state, pausedAt: Date.now() };
          break;
        case 'resume':
          state = { ...state, pausedAt: undefined };
          break;
        case 'kick': {
          state = kickPlayer(state, action.playerId, action.targetId);
          state = autoFillTeamVote(state);
          state = autoFillQuestVote(state);
          if (teamAllVoted(state) && state.phase === 'QUEST') {
            state = tallyQuest(state);
          }
          break;
        }
        case 'set-disconnected': {
          state = setDisconnected(state, action.playerId);
          state = autoFillTeamVote(state);
          if (state.phase === 'QUEST') {
            grace.start(action.playerId);
          }
          break;
        }
        case 'set-reconnected': {
          grace.cancel(action.playerId);
          state = setReconnected(state, action.playerId);
          break;
        }
        case 'plot-play': {
          const BLOCKED_PHASES = new Set(['NIGHT_PHASE', 'WAITING', 'ROLE_ASSIGNMENT', 'GAME_OVER']);
          if (BLOCKED_PHASES.has(state.phase)) {
            reject(senderPlayerId, `plot-play not allowed in phase ${state.phase}`);
            return;
          }
          const caster = state.players.find(p => p.id === action.playerId);
          if (!caster || !(caster.plotHand ?? []).includes(action.cardId)) {
            reject(senderPlayerId, `card ${action.cardId} not in hand`);
            return;
          }
          const def = PLOT_CARD_CATALOG[action.cardId as PlotCardId];
          if (!def) {
            reject(senderPlayerId, `unknown cardId ${action.cardId}`);
            return;
          }
          const expectedKeys = Object.keys(def.targetShape);
          const providedKeys = Object.keys(action.targets);
          const missingKeys = expectedKeys.filter(k => !providedKeys.includes(k));
          if (missingKeys.length > 0) {
            reject(senderPlayerId, `missing target keys: ${missingKeys.join(', ')}`);
            return;
          }
          // Remove card from hand, add to discard
          const players = state.players.map(p =>
            p.id === action.playerId
              ? { ...p, plotHand: (p.plotHand ?? []).filter(c => c !== action.cardId) }
              : p,
          );
          state = {
            ...state,
            players,
            plotDiscard: [...(state.plotDiscard ?? []), action.cardId],
          };
          // Route to per-card effect
          const result = applyPlotEffect(action.cardId as PlotCardId, {
            state,
            casterId: action.playerId,
            targets: action.targets,
          });
          state = result.state;
          // Broadcast public reveal
          for (const p of state.players) {
            opts.sendClient(p.id, {
              type: 'plot-public',
              playerId: action.playerId,
              cardId: action.cardId,
              revealed: result.publicRevealed,
            });
          }
          // Send private payload to caster if present
          if (result.privatePayload !== null) {
            opts.sendClient(action.playerId, {
              type: 'plot-private',
              payload: result.privatePayload,
            });
          }
          break;
        }
        case 'excalibur-flip':
          reject(senderPlayerId, `action ${action.type} not yet implemented by host`);
          return;
      }
    } catch (e) {
      reject(senderPlayerId, (e as Error).message);
      return;
    }
    broadcast();
  };

  fanoutRoleReveal();

  return {
    getState: () => state,
    applyLocalAction: (action: ActionT) => runAction(action, getActionPlayerId(action)),
    applyClientAction: (msg: ClientMessageT) => {
      if (msg.type === 'action') runAction(msg.action, getActionPlayerId(msg.action));
    },
  };
}

function getActionPlayerId(action: ActionT): PlayerId {
  return 'playerId' in action ? action.playerId : 'unknown';
}

function allPlayersVoted(s: GameState): boolean {
  const q = s.quests[s.quests.length - 1];
  if (!q) return false;
  return Object.keys(q.teamVotes).length === s.players.length;
}

function teamAllVoted(s: GameState): boolean {
  const q = s.quests[s.quests.length - 1];
  if (!q) return false;
  return q.questVotedBy.length === q.proposedTeam.length;
}

export function redactStateFor(s: GameState, viewerId: PlayerId): GameState {
  const redacted: Player[] = s.players.map(p =>
    p.id === viewerId ? p : { ...p, role: 'loyal-servant', allegiance: 'good' },
  );
  const quests = s.quests.map(q => {
    const { questVotedBy: _stripped, ...rest } = q;
    return rest as typeof q;
  });
  return { ...s, players: redacted, quests };
}
