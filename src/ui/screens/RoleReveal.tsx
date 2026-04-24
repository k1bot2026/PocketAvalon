import { useState } from 'react';
import type { Role } from '@/engine/types';
import { RoleCard } from '@/ui/role/RoleCard';
import { Button } from '@/ui/primitives/Button';
import './RoleReveal.css';

export interface RoleRevealProps {
  role: Role;
  playerName: string;
  onConfirm: () => void;
  /** Name of the Assassin — only shown when role is untrustworthy-servant. */
  assassinName?: string;
}

export function RoleReveal({ role, playerName, onConfirm, assassinName }: RoleRevealProps) {
  const [revealed, setRevealed] = useState(false);
  const [confirmed, setConfirmed] = useState(false);

  return (
    <div className="pa-role-reveal">
      <div className="pa-role-reveal-header">
        <div className="pa-role-reveal-greeting">Hold this phone privately, {playerName}.</div>
      </div>

      {!revealed ? (
        <div className="pa-role-reveal-cover">
          <p>Tap to reveal your role.</p>
          <Button onClick={() => setRevealed(true)}>Reveal</Button>
        </div>
      ) : (
        <>
          <RoleCard role={role} />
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
