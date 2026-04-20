import { useEffect, useMemo, useRef, useState } from 'react';
import type { GameConfig, GameState, PlayerId } from '@/engine/types';
import type { SeatInfo } from '@/engine/startGame';
import type { ActionT, HostMessageT } from '@/net/protocol';
import { createHost, type Host, type PrivatePayload } from '@/net/host';
import { joinAvalonRoom, generateRoomCode, type AvalonRoom } from '@/net/room';

export interface MeInfo { id: PlayerId; name: string; avatarColor: string; }

export interface HostRoom {
  roomCode: string;
  selfId: string | null;
  roster: SeatInfo[];
  state: GameState | null;
  privatePayload: PrivatePayload | null;
  lastRejection: string | null;
  /** Host transitions the lobby into an active game with the given config. */
  startGame: (config: GameConfig) => void;
  /** Dispatch an action from the host player's own UI. */
  dispatch: (action: ActionT) => void;
  leave: () => void;
}

export function useHostRoom(hostPlayer: MeInfo, initialRoomCode?: string): HostRoom {
  const [roomCode] = useState(initialRoomCode ?? generateRoomCode);
  const [roster, setRoster] = useState<SeatInfo[]>([hostPlayer]);
  const [state, setState] = useState<GameState | null>(null);
  const [privatePayload, setPrivate] = useState<PrivatePayload | null>(null);
  const [lastRejection, setLastRejection] = useState<string | null>(null);
  const [selfId, setSelfId] = useState<string | null>(null);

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

    room.onClient((msg, peerId) => {
      if (msg.type === 'join') {
        peerToPlayerRef.current.set(peerId, msg.player.id);
        playerToPeerRef.current.set(msg.player.id, peerId);
        setRoster((r) => r.find((x) => x.id === msg.player.id) ? r : [...r, msg.player]);
        room.sendHost({ type: 'welcome', yourPlayerId: msg.player.id }, peerId);
        if (hostRef.current) {
          room.sendHost({ type: 'state', state: hostRef.current.getState() }, peerId);
        }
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
        setRoster((r) => r.filter((p) => p.id !== playerId));
      }
      // In-game: the engine layer doesn't model disconnect-mid-game yet; just drop mapping.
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
      if (playerId === hostPlayer.id) return; // host reads own state via onStateChange
      const peerId = playerToPeerRef.current.get(playerId);
      if (!peerId) return;
      room.sendHost(msg, peerId);
    };

    const host = createHost({
      seats: roster,
      config,
      seed: Date.now() >>> 0,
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

  const leave = () => {
    roomRef.current?.leave();
    roomRef.current = null;
    hostRef.current = null;
  };

  return useMemo(
    () => ({ roomCode, selfId, roster, state, privatePayload, lastRejection, startGame, dispatch, leave }),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- startGame/dispatch/leave captured by closure
    [roomCode, selfId, roster, state, privatePayload, lastRejection],
  );
}
