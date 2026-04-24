import { useState } from 'react';
import { Button } from '@/ui/primitives/Button';
import type { Player, PlayerId } from '@/engine/types';
import './Recruitment.css';

export interface RecruitmentProps {
  assassin: Player;
  eligibleTargets: Player[];
  isAssassin: boolean;
  onGuess: (targetId: PlayerId) => void;
  splashVisible: boolean;
  onDismissSplash: () => void;
}

export function Recruitment({
  assassin, eligibleTargets, isAssassin,
  onGuess, splashVisible, onDismissSplash,
}: RecruitmentProps) {
  const [selected, setSelected] = useState<PlayerId | null>(null);

  if (splashVisible) {
    return (
      <div className="pa-recruitment-splash" onClick={onDismissSplash}>
        <img
          className="pa-recruitment-splash-img"
          src="/cards/splash/recruitment.svg"
          alt="Recruitment"
          onClick={onDismissSplash}
        />
        <div className="pa-recruitment-splash-hint">Tap to continue</div>
      </div>
    );
  }

  if (!isAssassin) {
    return (
      <div className="pa-recruitment">
        <h1>Recruitment</h1>
        <div className="pa-recruitment-waiting">
          <div className="pa-recruitment-waiting-name">{assassin.name}</div>
          <div className="pa-recruitment-waiting-label">The Assassin is choosing…</div>
        </div>
      </div>
    );
  }

  return (
    <div className="pa-recruitment">
      <h1>Recruitment</h1>
      <p className="pa-recruitment-sub">Guess the Untrustworthy Servant.</p>
      <div className="pa-recruitment-grid">
        {eligibleTargets.map(p => (
          <button
            key={p.id}
            className="pa-recruitment-player"
            data-selected={selected === p.id}
            onClick={() => setSelected(p.id)}
          >
            <span className="pa-recruitment-dot" style={{ background: p.avatarColor }} />
            <span>{p.name}</span>
          </button>
        ))}
      </div>
      <div className="pa-recruitment-actions">
        <Button
          disabled={!selected}
          onClick={() => selected && onGuess(selected)}
        >
          Guess the Untrustworthy Servant
        </Button>
      </div>
    </div>
  );
}
