import { useEffect, useMemo, useRef, useState } from 'react';
import type { GameState, PlayerId } from '@/engine/types';
import type { ActionT } from '@/net/protocol';
import { createClient, type Client, type PlotPublicEvent } from '@/net/client';
import type { Host, PrivatePayload } from '@/net/host';
import { joinAvalonRoom, type AvalonRoom } from '@/net/room';
import { shouldPromoteSelf } from '@/net/promoteToHost';
import { promoteSession } from './promoteSession';

export interface MeInfo { id: PlayerId; name: string; avatarColor: string; }

export interface ClientRoom {
  roomCode: string;
  connected: boolean;
  state: GameState | null;
  privatePayload: PrivatePayload | null;
  lastRejection: string | null;
  lastPublicPlot: PlotPublicEvent | null;
  clearPublicPlot: () => void;
  dispatch: (action: ActionT) => void;
  leave: () => void;
  latestSnapshot: () => GameState | null;
  latestState: () => GameState | null;
}

export function useClientRoom(me: MeInfo, roomCode: string): ClientRoom {
  const [connected, setConnected] = useState(false);
  const [state, setState] = useState<GameState | null>(null);
  const [privatePayload, setPrivate] = useState<PrivatePayload | null>(null);
  const [lastRejection, setLastRejection] = useState<string | null>(null);
  const [lastPublicPlot, setLastPublicPlot] = useState<PlotPublicEvent | null>(null);

  const roomRef = useRef<AvalonRoom | null>(null);
  const clientRef = useRef<Client | null>(null);
  /** The host is the first peer that sends us a welcome. We track their peerId for targeted sends. */
  const hostPeerRef = useRef<string | null>(null);
  const snapshotRef = useRef<GameState | null>(null);
  const lastStateRef = useRef<GameState | null>(null);
  const promotedHostRef = useRef<Host | null>(null);
  // Populated by presence broadcasts from the host (Task 2.5).
  const playerToPeerRef = useRef(new Map<string, string>());
  const peerToPlayerRef = useRef(new Map<string, string>());
  // Tracks the playerId of the most-recently-known host (updated on presence + host-migration).
  const deadHostPlayerIdRef = useRef<string | null>(null);

  const handleHostDrop = async () => {
    const snapshot = snapshotRef.current ?? lastStateRef.current;
    if (!snapshot) return;
    const deadHostId = deadHostPlayerIdRef.current;
    if (!deadHostId) return;

    if (!shouldPromoteSelf(snapshot, deadHostId, me.id)) {
      // Someone else will promote; wait for host-migration message (Task 2.5) to rebind.
      return;
    }

    const room = roomRef.current;
    if (!room) return;

    const newHost = promoteSession({
      snapshot,
      selfPlayerId: me.id,
      playerIdToPeerId: (playerId) => playerToPeerRef.current.get(playerId),
      room,
      onStateChange: (s) => setState(s),
    });
    promotedHostRef.current = newHost;

    // Broadcast host-migration so other clients rebind their hostPeerRef (Task 2.5).
    room.sendHost({ type: 'host-migration', newHostId: me.id });
  };

  useEffect(() => {
    const room = joinAvalonRoom(roomCode);
    roomRef.current = room;

    const client = createClient({
      send: (msg) => {
        const hostPeer = hostPeerRef.current;
        if (hostPeer) room.sendClient(msg, hostPeer);
        else room.sendClient(msg); // pre-welcome broadcast (host picks it up)
      },
      me,
      onState: (s) => { lastStateRef.current = s; setState(s); },
      onPrivate: (p) => setPrivate(p),
      onSnapshot: (s) => { snapshotRef.current = s; },
      onReject: (reason) => setLastRejection(reason),
      onWelcome: () => setConnected(true),
      onPresence: (roster) => {
        peerToPlayerRef.current.clear();
        playerToPeerRef.current.clear();
        for (const { peerId, playerId } of roster) {
          peerToPlayerRef.current.set(peerId, playerId);
          playerToPeerRef.current.set(playerId, peerId);
        }
        if (hostPeerRef.current) {
          const hostPlayerId = peerToPlayerRef.current.get(hostPeerRef.current);
          if (hostPlayerId) deadHostPlayerIdRef.current = hostPlayerId;
        }
      },
      onHostMigration: (newHostId) => {
        const newPeerId = playerToPeerRef.current.get(newHostId);
        if (newPeerId) hostPeerRef.current = newPeerId;
        deadHostPlayerIdRef.current = newHostId;
      },
      onPlotPublic: (event) => setLastPublicPlot(event),
      onPlotPrivate: (payload) => {
        console.info('[plot-private]', payload);
      },
    });
    clientRef.current = client;

    room.onHost((msg, peerId) => {
      if (msg.type === 'welcome') {
        hostPeerRef.current = peerId;
      }
      client.handleHostMessage(msg);
    });

    room.onPeerLeave((peerId) => {
      if (hostPeerRef.current === peerId) {
        void handleHostDrop();
      }
    });

    // Once at least one peer has joined, send the join message.
    // We use onPeerJoin as a simple handshake: whoever arrives first is treated as the host,
    // and we re-send join so the peer learns of us.
    let joined = false;
    const trySendJoin = () => {
      if (joined) return;
      joined = true;
      client.start();
    };
    room.onPeerJoin(() => {
      if (!joined) {
        trySendJoin();
      } else {
        // Already sent; re-announce in case the host joined after us.
        client.start();
      }
    });

    // If the host is already in the room when we join, Trystero will deliver
    // their onPeerJoin before our onHost handler misses messages — still need to send join.
    // Give the room a tick to settle, then send our join anyway.
    const kick = window.setTimeout(trySendJoin, 300);

    return () => {
      window.clearTimeout(kick);
      room.leave();
      roomRef.current = null;
      clientRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- roomCode and me are stable per-mount
  }, []);

  const dispatch = (action: ActionT) => {
    clientRef.current?.dispatch(action);
  };

  const leave = () => {
    roomRef.current?.leave();
    roomRef.current = null;
    clientRef.current = null;
  };

  const clearPublicPlot = () => setLastPublicPlot(null);

  return useMemo(
    () => ({
      roomCode,
      connected,
      state,
      privatePayload,
      lastRejection,
      lastPublicPlot,
      clearPublicPlot,
      dispatch,
      leave,
      latestSnapshot: () => snapshotRef.current,
      latestState: () => lastStateRef.current,
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [roomCode, connected, state, privatePayload, lastRejection, lastPublicPlot],
  );
}
