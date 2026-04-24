import { useState } from 'react';
import { RoleCard } from '@/ui/cards/RoleCard';
import type { Role } from '@/engine/types';
import './ViewRoleBadge.css';

export interface ViewRoleBadgeProps {
  role: Role;
  revealed?: boolean;
}

export function ViewRoleBadge({ role, revealed }: ViewRoleBadgeProps) {
  const [open, setOpen] = useState(false);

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

      {open && (
        <div
          className="pa-view-role-overlay"
          role="dialog"
          aria-label="Your role"
          onClick={() => setOpen(false)}
        >
          <div className="pa-view-role-modal" onClick={(e) => e.stopPropagation()}>
            <RoleCard role={role} revealed />
            <div className="pa-view-role-dismiss-hint">Tap anywhere to hide</div>
          </div>
        </div>
      )}
    </>
  );
}
