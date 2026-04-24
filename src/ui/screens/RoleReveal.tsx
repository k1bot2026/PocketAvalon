import { useState } from 'react';
import type { Role } from '@/engine/types';
import { Card } from '@/ui/cards/Card';
import { RoleCard } from '@/ui/cards/RoleCard';
import { Button } from '@/ui/primitives/Button';
import './RoleReveal.css';

export interface RoleRevealProps {
  role: Role;
  playerName: string;
  onConfirm: () => void;
  /** Name of the Assassin — only shown when role is untrustworthy-servant. */
  assassinName?: string;
}

const CardBack = () => (
  <div className="pa-role-reveal-card-back">
    <div className="pa-role-reveal-card-back-sigil" aria-hidden>✦</div>
    <div className="pa-role-reveal-card-back-hint">Tap to reveal your role</div>
  </div>
);

export function RoleReveal({ role, playerName, onConfirm, assassinName }: RoleRevealProps) {
  const [revealed, setRevealed] = useState(false);
  const [confirmed, setConfirmed] = useState(false);

  return (
    <div className="pa-role-reveal">
      <div className="pa-role-reveal-header">
        <div className="pa-role-reveal-greeting">Hold this phone privately, {playerName}.</div>
      </div>

      <div className="pa-role-reveal-card-wrap">
        <Card
          size="lg"
          faceUp={revealed}
          backArt={<CardBack />}
          frontArt={<RoleCard role={role} revealed />}
          onTap={revealed ? undefined : () => setRevealed(true)}
        />
      </div>

      {revealed && (
        <>
          {role === 'untrustworthy-servant' && assassinName && (
            <div className="pa-role-reveal-assassin-pill">
              You know the Assassin: <strong>{assassinName}</strong>
            </div>
          )}
          <div className="pa-role-reveal-actions">
            <Button disabled={confirmed} onClick={() => { setConfirmed(true); onConfirm(); }}>
              {confirmed ? 'Waiting for others…' : 'I understand'}
            </Button>
          </div>
        </>
      )}
    </div>
  );
}
