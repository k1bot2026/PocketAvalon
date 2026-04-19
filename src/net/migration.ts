import type { GameState, PlayerId } from '@/engine/types';

export function pickNewHost(s: GameState, deadHostId: PlayerId): PlayerId | null {
  const n = s.players.length;
  if (n === 0) return null;
  const start = s.leaderIndex;
  for (let i = 0; i < n; i++) {
    const p = s.players[(start + i) % n];
    if (!p) continue;
    if (p.id === deadHostId) continue;
    if (p.disconnected) continue;
    return p.id;
  }
  return null;
}
