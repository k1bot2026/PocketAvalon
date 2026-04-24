import './VoteCard.css';

export type VoteVariant = 'approve' | 'reject' | 'success' | 'fail';
export type VoteState = 'idle' | 'selected';

export interface VoteCardProps {
  variant: VoteVariant;
  state?: VoteState;
  disabled?: boolean;
  onSelect: () => void;
}

const LABELS: Record<VoteVariant, string> = {
  approve: 'Approve',
  reject: 'Reject',
  success: 'Success',
  fail: 'Fail',
};

function DiamondSVG({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 60 80" aria-hidden="true" focusable="false">
      <polygon points="30,4 56,30 30,76 4,30" className="pa-vote-card-diamond-shape" />
      <polygon points="30,4 56,30 30,30" className="pa-vote-card-diamond-hi" />
    </svg>
  );
}

function ChaliceSVG({ className, variant }: { className?: string; variant: 'success' | 'fail' }) {
  return (
    <svg className={className} viewBox="0 0 60 80" aria-hidden="true" focusable="false">
      <path
        d="M18,8 L42,8 L36,38 Q36,50 30,54 Q24,50 24,38 Z"
        className="pa-vote-card-chalice-cup"
      />
      <rect x="26" y="54" width="8" height="14" className="pa-vote-card-chalice-stem" />
      <rect x="18" y="68" width="24" height="4" rx="2" className="pa-vote-card-chalice-base" />
      {variant === 'fail' && (
        <path
          d="M24,14 Q30,22 36,14 Q38,20 30,26 Q22,20 24,14 Z"
          className="pa-vote-card-chalice-flame"
        />
      )}
    </svg>
  );
}

export function VoteCard({ variant, state = 'idle', disabled = false, onSelect }: VoteCardProps) {
  const label = LABELS[variant];
  const isDiamond = variant === 'approve' || variant === 'reject';

  return (
    <button
      className={`pa-vote-card pa-vote-card--${variant}`}
      aria-label={label}
      data-state={state}
      disabled={disabled}
      onClick={onSelect}
    >
      {isDiamond ? (
        <DiamondSVG className="pa-vote-card-art" />
      ) : (
        <ChaliceSVG className="pa-vote-card-art" variant={variant as 'success' | 'fail'} />
      )}
      <span className="pa-vote-card-label">{label}</span>
    </button>
  );
}
