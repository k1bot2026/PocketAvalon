import { useEffect, type ReactNode } from 'react';
import './Sheet.css';

export interface SheetProps {
  open: boolean;
  onClose?: () => void;
  children: ReactNode;
  title?: string;
  dismissible?: boolean;
}

export function Sheet({ open, onClose, children, title, dismissible = true }: SheetProps) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && dismissible) onClose?.();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, dismissible, onClose]);

  if (!open) return null;
  return (
    <div className="pa-sheet-backdrop" onClick={dismissible ? onClose : undefined} role="dialog" aria-modal>
      <div className="pa-sheet" onClick={(e) => e.stopPropagation()}>
        {title && <h2 className="pa-sheet-title">{title}</h2>}
        <div className="pa-sheet-content">{children}</div>
      </div>
    </div>
  );
}
