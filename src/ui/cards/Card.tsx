import './Card.css';

export interface CardProps {
  backArt: React.ReactNode;
  frontArt: React.ReactNode;
  faceUp: boolean;
  onTap?: () => void;
  size?: 'sm' | 'md' | 'lg';
  disabled?: boolean;
}

export function Card({ backArt, frontArt, faceUp, onTap, size = 'md', disabled = false }: CardProps) {
  const inner = (
    <div
      className={`pa-card-inner ${faceUp ? 'pa-card-inner--face-up' : 'pa-card-inner--face-down'}`}
      data-testid="card-inner"
    >
      <div className="pa-card-face pa-card-face--back" aria-hidden={faceUp}>{backArt}</div>
      <div className="pa-card-face pa-card-face--front" aria-hidden={!faceUp}>{frontArt}</div>
    </div>
  );

  if (onTap) {
    return (
      <button
        className={`pa-card pa-card--${size}`}
        onClick={onTap}
        disabled={disabled}
      >
        {inner}
      </button>
    );
  }

  return (
    <div className={`pa-card pa-card--${size}`}>
      {inner}
    </div>
  );
}
