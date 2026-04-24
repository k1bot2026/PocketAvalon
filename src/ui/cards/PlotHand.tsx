import { useState } from 'react';
import { PlotCard } from './PlotCard';
import type { PlotCardDef } from './PlotCard';
import './PlotHand.css';

export interface PlotHandProps {
  cards: PlotCardDef[];
  /** Called with card id when the Play button is pressed. */
  onPlay?: (cardId: string) => void;
}

export function PlotHand({ cards, onPlay }: PlotHandProps) {
  const [expanded, setExpanded] = useState(false);

  return (
    <div className="pa-plot-hand" data-expanded={expanded}>
      <button
        className="pa-plot-hand-pill"
        data-testid="plot-hand-pill"
        onClick={() => setExpanded(e => !e)}
        aria-expanded={expanded}
        aria-label={expanded ? 'Collapse hand' : 'Expand hand'}
      >
        <span className="pa-plot-hand-label">Plot Cards</span>
        <span className="pa-plot-hand-badge" data-testid="plot-hand-count">{cards.length}</span>
      </button>

      {expanded && (
        <div className="pa-plot-hand-tray" role="list">
          {cards.map(card => (
            <div key={card.id} role="listitem">
              <PlotCard
                card={card}
                faceUp
                playable={!!onPlay}
                onPlay={onPlay ? () => onPlay(card.id) : undefined}
              />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
