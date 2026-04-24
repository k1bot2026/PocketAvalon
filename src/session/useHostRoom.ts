import { useEffect, useMemo, useRef, useState } from 'react';
import type { GameConfig, GameState, PlayerId } from '@/engine/types';
import type { SeatInfo } from '@/engine/startGame';
import type { ActionT, HostMessageT } from '@/net/protocol';
import { createHost, type Host, type PrivatePayload } from '@/net/host';
import type { PlotPublicEvent } from '@/net/client';
import { joinAvalonRoom, generateRoomCode, type AvalonRoom } from '@/net/room';
import { generateBotSeat, nextBotAction, isBot } from './bot-driver';

export interface MeInfo { id: PlayerId; name: string; avatarColor: string; }

export interface HostRoom {
  roomCode: string;
  selfId: string | null;
  roster: SeatInfo[];
  state: GameState | null;
  privatePayload: PrivatePayload | null;
  lastRejection: string | null;
  lastPublicPlot: PlotPublicEvent | null;
  clearPublicPlot: () => void;
  /** Host transitions the lobby into an active game with the given config. */
  startGame: (config: GameConfig) => void;
  /** Dispatch an action from the host player's own UI. */
  dispatch: (action: ActionT) => void;
  /** Dev: add a fake bot player to the roster (only valid pre-start). */
  addBot: () => void;
  /** Dev: fill the roster to targetCount with bots. */
  fillBots: (targetCount: number) => void;
  /** Reset a finished game back to setup, preserving the roster + room. */
  resetGame: () => void;
  leave: () => void;
}

export function useHostRoom(hostPlayer: MeInfo, initialRoomCode?: string, seedOverride?: number): HostRoom {
  const [roomCode] = useState(initialRoomCode ?? generateRoomCode);
  const [roster, setRoster] = useState<SeatInfo[]>([hostPlayer]);
  const [state, setState] = useState<GameState | null>(null);
  const [privatePayload, setPrivate] = useState<PrivatePayload | null>(null);
  const [lastRejection, setLastRejection] = useState<string | null>(null);
  const [selfId, setSelfId] = useState<string | null>(null);
  const [lastPublicPlot, setLastPublicPlot] = useState<PlotPublicEvent | null>(null);

  const roomRef = useRef<AvalonRoom | null>(null);
  const hostRef = useRef<Host | null>(null);
  /** peerId → playerId (host's own peer maps to hostPlayer.id) */
  const peerToPlayerRef = useRef(new Map<string, PlayerId>());
  /** playerId → peerId (reverse lookup, excludes the host — host state is updated locally) */
  const playerToPeerRef = useRef(new Map<PlayerId, string>());

  useEffect(() => {
    const room = joinAvalonRoom(roomCode);
    roomRef.current = room;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- selfId comes from the trystero room we just joined; there is no earlier place to capture it
    setSelfId(room.selfId);
    peerToPlayerRef.current.set(room.selfId, hostPlayer.id);

    const broadcastPresence = () => {
      const r = roomRef.current;
      if (!r) return;
      const roster = Array.from(peerToPlayerRef.current.entries()).map(
        ([peerId, playerId]) => ({ peerId, playerId })
      );
      r.sendHost({ type: 'presence', roster });
    };

    room.onClient((msg, peerId) => {
      if (msg.type === 'join') {
        const existingRoster = roster.find((x) => x.id === msg.player.id);
        peerToPlayerRef.current.set(peerId, msg.player.id);
        playerToPeerRef.current.set(msg.player.id, peerId);

        if (!existingRoster) {
          setRoster((r) => r.find((x) => x.id === msg.player.id) ? r : [...r, msg.player]);
        } else if (hostRef.current) {
          // Reconnect mid-game — clear disconnected flag and resend state.
          hostRef.current.applyLocalAction({ type: 'set-reconnected', playerId: msg.player.id });
        }

        room.sendHost({ type: 'welcome', yourPlayerId: msg.player.id }, peerId);
        if (hostRef.current) {
          room.sendHost({ type: 'state', state: hostRef.current.getState() }, peerId);
        }
        broadcastPresence();
        return;
      }
      if (msg.type === 'action') {
        hostRef.current?.applyClientAction(msg);
      }
    });

    room.onPeerLeave((peerId) => {
      const playerId = peerToPlayerRef.current.get(peerId);
      if (!playerId) return;
      peerToPlayerRef.current.delete(peerId);
      playerToPeerRef.current.delete(playerId);
      if (!hostRef.current) {
        // Pre-game: drop from roster.
        setRoster((r) => r.filter((p) => p.id !== playerId));
        broadcastPresence();
        return;
      }
      // Mid-game: mark player disconnected and let engine handle auto-vote.
      hostRef.current.applyLocalAction({ type: 'set-disconnected', playerId });
      broadcastPresence();
    });

    return () => {
      room.leave();
      roomRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- roomCode and hostPlayer are stable per-mount
  }, []);

  const startGame = (config: GameConfig) => {
    const room = roomRef.current;
    if (!room) throw new Error('room not ready');
    if (hostRef.current) throw new Error('game already started');
    if (roster.length !== config.playerCount) {
      throw new Error(`need exactly ${config.playerCount} players (have ${roster.length})`);
    }

    const seatsByPlayerId = new Map(roster.map((s) => [s.id, s] as const));

    const sendToPlayer = (playerId: PlayerId, msg: HostMessageT) => {
      if (playerId === hostPlayer.id) {
        // Host reads own state via onStateChange, but plot messages need local delivery.
        if (msg.type === 'plot-public') {
          setLastPublicPlot({ playerId: msg.playerId, cardId: msg.cardId, revealed: msg.revealed });
        } else if (msg.type === 'plot-private') {
          console.info('[plot-private host]', msg.payload);
        }
        return;
      }
      const peerId = playerToPeerRef.current.get(playerId);
      if (!peerId) return;
      room.sendHost(msg, peerId);
    };

    const host = createHost({
      seats: roster,
      config,
      seed: seedOverride !== undefined ? seedOverride : (Date.now() >>> 0),
      sendClient: (playerId, hostMsg) => sendToPlayer(playerId, hostMsg),
      sendPrivate: (playerId, payload) => {
        if (playerId === hostPlayer.id) setPrivate(payload);
        else sendToPlayer(playerId, { type: 'private', payload });
      },
      sendSnapshot: (playerId, gs) => sendToPlayer(playerId, { type: 'snapshot', state: gs }),
      sendRejectTo: (playerId, reason) => {
        if (playerId === hostPlayer.id) setLastRejection(reason);
        else sendToPlayer(playerId, { type: 'reject', reason });
      },
      onStateChange: (gs) => setState(gs),
    });
    hostRef.current = host;
    setState(host.getState());
    // Ensure the initial state is also fanned out to joined clients.
    for (const seat of roster) {
      if (seat.id === hostPlayer.id) continue;
      const peerId = playerToPeerRef.current.get(seat.id);
      if (peerId) room.sendHost({ type: 'state', state: host.getState() }, peerId);
    }
    void seatsByPlayerId; // reserved for future seat re-ordering
  };

  const dispatch = (action: ActionT) => {
    const h = hostRef.current;
    if (!h) return;
    h.applyLocalAction(action);
    setState(h.getState());
  };

  const addBot = () => {
    if (hostRef.current) return; // cannot add bots mid-game
    setRoster(r => [...r, generateBotSeat()]);
  };

  const fillBots = (targetCount: number) => {
    if (hostRef.current) return;
    setRoster(r => {
      const need = Math.max(0, targetCount - r.length);
      if (need === 0) return r;
      return [...r, ...Array.from({ length: need }, () => generateBotSeat())];
    });
  };

  /** Reset the game so the host can configure and start a new one with the same roster. */
  const resetGame = () => {
    hostRef.current = null;
    setState(null);
    setPrivate(null);
    setLastRejection(null);
  };

  // Bot driver: after every state change, if there is a bot action to dispatch,
  // dispatch it on a small timer so the UI gets to render each step.
  // ROLE_ASSIGNMENT is special: the host's confirmations set is internal so
  // confirm-role-reveal doesn't produce a visible state change; we blast all
  // bot confirms in one staggered loop instead of polling per state update.
  useEffect(() => {
    if (!state) return;
    const bots = roster.filter(p => isBot(p.id));
    if (bots.length === 0) return;

    if (state.phase === 'ROLE_ASSIGNMENT') {
      const timers: number[] = [];
      bots.forEach((bot, i) => {
        timers.push(window.setTimeout(() => {
          const host = hostRef.current;
          if (!host) return;
          host.applyLocalAction({ type: 'confirm-role-reveal', playerId: bot.id });
          setState(host.getState());
        }, 250 + i * 180));
      });
      return () => timers.forEach(clearTimeout);
    }

    const next = nextBotAction(state, hostPlayer.id);
    if (!next) return;
    const h = setTimeout(() => {
      const host = hostRef.current;
      if (!host) return;
      host.applyLocalAction(next);
      setState(host.getState());
    }, 350);
    return () => clearTimeout(h);
  }, [state, roster, hostPlayer.id]);

  const leave = () => {
    roomRef.current?.leave();
    roomRef.current = null;
    hostRef.current = null;
  };

  const clearPublicPlot = () => setLastPublicPlot(null);

  return useMemo(
    () => ({ roomCode, selfId, roster, state, privatePayload, lastRejection, lastPublicPlot, clearPublicPlot, startGame, dispatch, addBot, fillBots, resetGame, leave }),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- startGame/dispatch/leave captured by closure
    [roomCode, selfId, roster, state, privatePayload, lastRejection, lastPublicPlot],
  );
}
