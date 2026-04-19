import { joinRoom as trysteroJoin, selfId as trysteroSelfId } from 'trystero';
import { ClientMessage, HostMessage, type ClientMessageT, type HostMessageT } from './protocol';

export interface AvalonRoom {
  selfId: string;
  sendClient: (msg: ClientMessageT, peerId?: string) => void;
  sendHost: (msg: HostMessageT, peerId?: string) => void;
  onClient: (handler: (msg: ClientMessageT, peerId: string) => void) => void;
  onHost: (handler: (msg: HostMessageT, peerId: string) => void) => void;
  onPeerJoin: (fn: (peerId: string) => void) => void;
  onPeerLeave: (fn: (peerId: string) => void) => void;
  leave: () => void;
}

const APP_ID = 'pocketavalon';
const CLIENT_CHANNEL = 'cli';
const HOST_CHANNEL = 'hst';

export function joinAvalonRoom(roomCode: string): AvalonRoom {
  const lowered = roomCode.toLowerCase();
  const room = trysteroJoin({ appId: APP_ID }, lowered);
  const [sendCliRaw, onCliRaw] = room.makeAction(CLIENT_CHANNEL);
  const [sendHstRaw, onHstRaw] = room.makeAction(HOST_CHANNEL);

  const clientHandlers: Array<(msg: ClientMessageT, peerId: string) => void> = [];
  const hostHandlers: Array<(msg: HostMessageT, peerId: string) => void> = [];

  onCliRaw((data, peerId) => {
    const parsed = ClientMessage.safeParse(data);
    if (!parsed.success) {
      console.warn('[avalon-room] drop malformed client message', parsed.error.issues);
      return;
    }
    clientHandlers.forEach(h => h(parsed.data, peerId));
  });

  onHstRaw((data, peerId) => {
    const parsed = HostMessage.safeParse(data);
    if (!parsed.success) {
      console.warn('[avalon-room] drop malformed host message', parsed.error.issues);
      return;
    }
    hostHandlers.forEach(h => h(parsed.data, peerId));
  });

  return {
    selfId: trysteroSelfId,
    sendClient: (msg, peerId) => {
      if (peerId) sendCliRaw(msg as never, peerId);
      else sendCliRaw(msg as never);
    },
    sendHost: (msg, peerId) => {
      if (peerId) sendHstRaw(msg as never, peerId);
      else sendHstRaw(msg as never);
    },
    onClient: (h) => { clientHandlers.push(h); },
    onHost: (h) => { hostHandlers.push(h); },
    onPeerJoin: (fn) => { room.onPeerJoin(fn); },
    onPeerLeave: (fn) => { room.onPeerLeave(fn); },
    leave: () => room.leave(),
  };
}

export function generateRoomCode(): string {
  const letters = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 6; i++) {
    code += letters[Math.floor(Math.random() * letters.length)];
  }
  return code;
}
