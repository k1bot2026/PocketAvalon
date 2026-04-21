import type { GameState, PlayerId } from '@/engine/types';
import { createHost, type Host } from '@/net/host';
import type { AvalonRoom } from '@/net/room';
import type { HostMessageT } from '@/net/protocol';

export interface PromoteOptions {
  snapshot: GameState;
  selfPlayerId: PlayerId;
  playerIdToPeerId: (playerId: PlayerId) => string | undefined;
  room: AvalonRoom;
  onStateChange: (state: GameState) => void;
}

export function promoteSession(opts: PromoteOptions): Host {
  const sendToPlayer = (playerId: PlayerId, msg: HostMessageT) => {
    if (playerId === opts.selfPlayerId) return;
    const peerId = opts.playerIdToPeerId(playerId);
    if (!peerId) return;
    opts.room.sendHost(msg, peerId);
  };

  const host = createHost({
    seats: opts.snapshot.players.map(p => ({
      id: p.id, name: p.name, avatarColor: p.avatarColor,
    })),
    config: opts.snapshot.config,
    seed: 0,
    initialState: opts.snapshot,
    sendClient: (pid, msg) => sendToPlayer(pid, msg),
    sendPrivate: () => { /* private payloads cannot be reconstructed — clients keep theirs */ },
    sendSnapshot: (pid, gs) => sendToPlayer(pid, { type: 'snapshot', state: gs }),
    sendRejectTo: (pid, reason) => sendToPlayer(pid, { type: 'reject', reason }),
    onStateChange: (gs) => opts.onStateChange(gs),
  });

  return host;
}
