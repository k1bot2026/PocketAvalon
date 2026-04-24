import { useState } from 'react';
import { Sheet } from '@/ui/primitives/Sheet';
import { Button } from '@/ui/primitives/Button';
import { RoleCard } from './RoleCard';
import type { Role } from '@/engine/types';
import './ViewRoleBadge.css';

export interface ViewRoleBadgeProps {
  role: Role;
  revealed?: boolean;
}

export function ViewRoleBadge({ role, revealed }: ViewRoleBadgeProps) {
  const [open, setOpen] = useState(false);
  const [cardShown, setCardShown] = useState(false);

  const handleClose = () => {
    setOpen(false);
    setCardShown(false);
  };

  return (
    <>
      <button
        className="pa-view-role-badge"
        onClick={() => setOpen(true)}
        aria-label="View my role"
        title="View your role"
      >
        <span className="pa-view-role-icon" aria-hidden>☰</span>
        {revealed && <span className="pa-view-role-revealed-flag" aria-label="Revealed" title="You have been revealed to all players" />}
      </button>

      <Sheet open={open} onClose={handleClose} title="Your role">
        {!cardShown ? (
          <div className="pa-view-role-cover">
            <p>Hold the phone privately before revealing.</p>
            <Button onClick={() => setCardShown(true)}>Reveal</Button>
            <Button variant="ghost" onClick={handleClose}>Cancel</Button>
          </div>
        ) : (
          <div className="pa-view-role-body">
            <RoleCard role={role} />
            <Button variant="secondary" onClick={handleClose}>Hide</Button>
          </div>
        )}
      </Sheet>
    </>
  );
}
