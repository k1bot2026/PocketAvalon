import type { ActionT, ClientMessageT, HostMessageT } from './protocol';
import type { GameState } from '@/engine/types';
import type { PrivatePayload } from './host';

export interface MeInfo {
  id: string;
  name: string;
  avatarColor: string;
}

export interface PlotPublicEvent {
  playerId: string;
  cardId: string;
  revealed: unknown;
}

export interface ClientOptions {
  send: (msg: ClientMessageT) => void;
  me: MeInfo;
  onState?: (state: GameState) => void;
  onPrivate?: (payload: PrivatePayload) => void;
  onSnapshot?: (state: GameState) => void;
  onReject?: (reason: string) => void;
  onWelcome?: (yourPlayerId: string) => void;
  onPresence?: (roster: Array<{ peerId: string; playerId: string }>) => void;
  onHostMigration?: (newHostId: string) => void;
  onPlotPublic?: (event: PlotPublicEvent) => void;
  onPlotPrivate?: (payload: unknown) => void;
}

export interface Client {
  start: () => void;
  dispatch: (action: ActionT) => void;
  handleHostMessage: (msg: HostMessageT) => void;
  latestSnapshot: () => GameState | null;
  hasWelcomed: () => boolean;
}

export function createClient(opts: ClientOptions): Client {
  let snapshot: GameState | null = null;
  let welcomed = false;
  const queue: ClientMessageT[] = [];

  const flush = () => {
    while (queue.length) {
      const msg = queue.shift()!;
      opts.send(msg);
    }
  };

  return {
    start: () => {
      const joinMsg: ClientMessageT = { type: 'join', player: opts.me };
      opts.send(joinMsg);
    },
    dispatch: (action) => {
      const msg: ClientMessageT = { type: 'action', action };
      if (!welcomed) {
        queue.push(msg);
        return;
      }
      opts.send(msg);
    },
    handleHostMessage: (msg) => {
      switch (msg.type) {
        case 'welcome':
          welcomed = true;
          opts.onWelcome?.(msg.yourPlayerId);
          flush();
          break;
        case 'state':
          opts.onState?.(msg.state as GameState);
          break;
        case 'private':
          opts.onPrivate?.(msg.payload as PrivatePayload);
          break;
        case 'snapshot':
          snapshot = msg.state as GameState;
          opts.onSnapshot?.(snapshot);
          break;
        case 'reject':
          opts.onReject?.(msg.reason);
          break;
        case 'presence':
          opts.onPresence?.(msg.roster);
          break;
        case 'host-migration':
          opts.onHostMigration?.(msg.newHostId);
          break;
        case 'plot-public':
          opts.onPlotPublic?.({ playerId: msg.playerId, cardId: msg.cardId, revealed: msg.revealed });
          break;
        case 'plot-private':
          opts.onPlotPrivate?.(msg.payload);
          break;
      }
    },
    latestSnapshot: () => snapshot,
    hasWelcomed: () => welcomed,
  };
}
