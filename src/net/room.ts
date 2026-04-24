import { joinRoom as joinTorrent, selfId as trysteroSelfId } from '@trystero-p2p/torrent';
import { joinRoom as joinNostr } from '@trystero-p2p/nostr';
import { joinRoom as joinMqtt } from '@trystero-p2p/mqtt';
import { TURN_SERVERS } from './turn';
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

type Strategy = 'torrent' | 'nostr' | 'mqtt';

function selectStrategy(): Strategy {
  if (typeof window === 'undefined') return 'mqtt';
  const params = new URLSearchParams(window.location.search);
  const s = params.get('signal');
  if (s === 'nostr' || s === 'mqtt' || s === 'torrent') return s;
  return 'mqtt'; // MQTT is more reliable than BitTorrent across restrictive networks
}

const STRATEGY: Strategy = selectStrategy();

const APP_ID = 'pocketavalon';
const CLIENT_CHANNEL = 'cli';
const HOST_CHANNEL = 'hst';

// Trystero's default MQTT broker list starts with test.mosquitto.org, which now
// rejects anonymous wss clients ("Connection refused: Not authorized"). That
// broker's failed connect Promise never resolves, which — combined with the
// default redundancy of 4 — stalls peer discovery. Override with the other four
// defaults and lower redundancy so peers find each other even if more brokers
// have transient outages.
const MQTT_RELAY_URLS = [
  'wss://broker.emqx.io:8084/mqtt',
  'wss://broker.hivemq.com:8884/mqtt',
  'wss://public:public@public.cloud.shiftr.io',
  'wss://broker-cn.emqx.io:8084/mqtt',
];
const MQTT_RELAY_REDUNDANCY = 2;

export function joinAvalonRoom(roomCode: string): AvalonRoom {
  const lowered = roomCode.toLowerCase();
  const baseConfig = { appId: APP_ID, turnConfig: TURN_SERVERS };
  const room = STRATEGY === 'nostr'
    ? joinNostr(baseConfig, lowered)
    : STRATEGY === 'torrent'
    ? joinTorrent(baseConfig, lowered)
    : joinMqtt({ ...baseConfig, relayUrls: MQTT_RELAY_URLS, relayRedundancy: MQTT_RELAY_REDUNDANCY }, lowered);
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

export function buildJoinUrl(roomCode: string): string {
  if (typeof window === 'undefined') {
    return `/play?room=${roomCode}`;
  }
  const url = new URL(window.location.origin);
  url.pathname = '/play';
  url.searchParams.set('room', roomCode);
  if (STRATEGY !== 'mqtt') url.searchParams.set('signal', STRATEGY);
  return url.toString();
}
