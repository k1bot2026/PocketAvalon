import type { Player, Phase, PlayerId } from '@/engine/types';
import './DisconnectBanner.css';

export interface DisconnectBannerProps {
  players: Array<Pick<Player, 'id' | 'name' | 'disconnected'>>;
  phase: Phase;
  isLeader: boolean;
  onKick?: (playerId: PlayerId) => void;
}

const VOTING_PHASES: Phase[] = ['TEAM_PROPOSAL', 'TEAM_VOTE', 'QUEST'];

export function DisconnectBanner({ players, phase, isLeader, onKick }: DisconnectBannerProps) {
  const missing = players.filter(p => p.disconnected);
  if (missing.length === 0) return null;

  const showKick = isLeader && onKick && VOTING_PHASES.includes(phase);
  const names = missing.map(p => p.name).join(', ');

  return (
    <div className="pa-dc-banner" role="status">
      <span className="pa-dc-banner-dot" aria-hidden />
      <span className="pa-dc-banner-text">
        {missing.length === 1 ? `${names} disconnected` : `${missing.length} players disconnected (${names})`}
      </span>
      {showKick && missing.length === 1 && (
        <button className="pa-dc-banner-kick" onClick={() => onKick!(missing[0]!.id)}>
          Kick
        </button>
      )}
    </div>
  );
}
