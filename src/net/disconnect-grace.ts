import type { PlayerId } from '@/engine/types';

const GRACE_MS = 30_000;

export type GraceCallback = (playerId: PlayerId) => void;

export function createDisconnectGrace(onExpire: GraceCallback) {
  const timers = new Map<PlayerId, ReturnType<typeof setTimeout>>();

  return {
    start(playerId: PlayerId): void {
      if (timers.has(playerId)) return;
      const id = setTimeout(() => {
        timers.delete(playerId);
        onExpire(playerId);
      }, GRACE_MS);
      timers.set(playerId, id);
    },

    cancel(playerId: PlayerId): void {
      const id = timers.get(playerId);
      if (id !== undefined) {
        clearTimeout(id);
        timers.delete(playerId);
      }
    },
  };
}
