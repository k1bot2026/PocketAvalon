import type { Player, Phase, PlayerId } from '@/engine/types';
import './DisconnectBanner.css';

export interface DisconnectBannerProps {
  players: Array<Pick<Player, 'id' | 'name' | 'disconnected'>>;
  phase: Phase;
  isLeader: boolean;
  onKick?: (playerId: PlayerId) => void;
}

export function DisconnectBanner({ players, phase, isLeader, onKick }: DisconnectBannerProps) {
  // phase/isLeader/onKick reserved for the upcoming disconnect + kick flow.
  void phase; void isLeader; void onKick;
  const missing = players.filter(p => p.disconnected);
  if (missing.length === 0) return null;

  const names = missing.map(p => p.name).join(', ');
  return (
    <div className="pa-dc-banner" role="status">
      <span className="pa-dc-banner-dot" aria-hidden />
      <span className="pa-dc-banner-text">
        {missing.length === 1 ? `${names} disconnected` : `${missing.length} players disconnected (${names})`}
      </span>
    </div>
  );
}
