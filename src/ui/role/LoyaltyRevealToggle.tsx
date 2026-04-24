import { useState } from 'react';
import './LoyaltyRevealToggle.css';

export interface LoyaltyRevealToggleProps {
  onReveal: (claimed: 'good' | 'evil') => void;
}

export function LoyaltyRevealToggle({ onReveal }: LoyaltyRevealToggleProps) {
  const [chosen, setChosen] = useState<'good' | 'evil' | null>(null);

  const pick = (v: 'good' | 'evil') => {
    if (chosen) return;
    setChosen(v);
    onReveal(v);
  };

  return (
    <div className="pa-loyalty-toggle">
      <div className="pa-loyalty-toggle-heading">Reveal your loyalty</div>
      <div className="pa-loyalty-toggle-buttons">
        <button
          className="pa-loyalty-btn pa-loyalty-btn--true"
          disabled={chosen !== null}
          data-selected={chosen === 'good' ? 'true' : undefined}
          onClick={() => pick('good')}
        >
          Show true
        </button>
        <button
          className="pa-loyalty-btn pa-loyalty-btn--false"
          disabled={chosen !== null}
          data-selected={chosen === 'evil' ? 'true' : undefined}
          onClick={() => pick('evil')}
        >
          Show false
        </button>
      </div>
    </div>
  );
}
