import { Card } from './Card';
import './PlotCard.css';

export interface PlotCardDef {
  id: string;
  title: string;
  rules: string;
}

interface PlotCardProps {
  card: PlotCardDef;
  faceUp: boolean;
  playable?: boolean;
  onPlay?: () => void;
}

function FrontFace({ card, playable, onPlay }: { card: PlotCardDef; playable?: boolean; onPlay?: () => void }) {
  return (
    <div className="pa-plot-card-front">
      <img
        className="pa-plot-card-art"
        src="/cards/backs/plot.svg"
        alt=""
        aria-hidden="true"
      />
      <div className="pa-plot-card-info">
        <div className="pa-plot-card-title">{card.title}</div>
        <div className="pa-plot-card-rules">{card.rules}</div>
        {playable && onPlay && (
          <button
            className="pa-plot-card-play"
            onClick={(e) => { e.stopPropagation(); onPlay(); }}
            aria-label={`Play ${card.title}`}
          >
            Play
          </button>
        )}
      </div>
    </div>
  );
}

function BackFace() {
  return (
    <img
      className="pa-plot-card-back-art"
      src="/cards/backs/plot.svg"
      alt=""
      aria-hidden="true"
    />
  );
}

export function PlotCard({ card, faceUp, playable = false, onPlay }: PlotCardProps) {
  return (
    <div className="pa-plot-card">
      <Card
        frontArt={<FrontFace card={card} playable={playable} onPlay={onPlay} />}
        backArt={<BackFace />}
        faceUp={faceUp}
        size="md"
      />
    </div>
  );
}
