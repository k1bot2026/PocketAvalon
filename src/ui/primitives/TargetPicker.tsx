import { useState, useEffect } from 'react';
import type { Player, PlayerId } from '@/engine/types';
import './TargetPicker.css';

export type TargetPickerMode = 'player' | 'neighbor' | 'plot-card';

export interface TargetPickerProps {
  mode: TargetPickerMode;
  players: Player[];
  selfId: PlayerId;
  leftRight?: [PlayerId | null, PlayerId | null];
  hand?: string[];
  title: string;
  confirmLabel?: string;
  onPick: (targetId: string) => void;
  onCancel: () => void;
}

export function TargetPicker({
  mode, players, selfId, leftRight, hand,
  title, confirmLabel = 'Confirm', onPick, onCancel,
}: TargetPickerProps) {
  const [selected, setSelected] = useState<string | null>(null);

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCancel();
      if (e.key === 'Enter' && selected !== null) onPick(selected);
    };
    document.addEventListener('keydown', handler);
    return () => document.removeEventListener('keydown', handler);
  }, [selected, onPick, onCancel]);

  return (
    <div
      className="pa-target-picker-overlay"
      data-testid="target-picker-backdrop"
      onClick={onCancel}
    >
      <div
        className="pa-target-picker-card"
        onClick={e => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label={title}
      >
        <h2 className="pa-target-picker-title">{title}</h2>

        {mode === 'player' && (
          <div className="pa-target-picker-grid">
            {players.filter(p => p.id !== selfId).map(p => (
              <button
                key={p.id}
                className="pa-target-picker-pill"
                data-selected={selected === p.id}
                onClick={() => setSelected(p.id)}
              >
                <span className="pa-target-picker-dot" style={{ background: p.avatarColor }} />
                <span>{p.name}</span>
              </button>
            ))}
          </div>
        )}

        {mode === 'neighbor' && (
          <div className="pa-target-picker-neighbors">
            {(['left', 'right'] as const).map((side, i) => {
              const neighborId = leftRight?.[i] ?? null;
              const neighbor = neighborId ? players.find(p => p.id === neighborId) : null;
              return (
                <button
                  key={side}
                  className="pa-target-picker-pill"
                  data-selected={selected === neighborId}
                  disabled={neighborId === null}
                  aria-label={neighbor ? neighbor.name : `${side} neighbor`}
                  onClick={() => neighborId && setSelected(neighborId)}
                >
                  {neighbor ? (
                    <>
                      <span className="pa-target-picker-dot" style={{ background: neighbor.avatarColor }} />
                      <span>{neighbor.name}</span>
                    </>
                  ) : (
                    <span className="pa-target-picker-empty">—</span>
                  )}
                </button>
              );
            })}
          </div>
        )}

        {mode === 'plot-card' && (
          <div className="pa-target-picker-cards">
            {(hand ?? []).map((cardId, idx) => (
              <button
                key={`${cardId}-${idx}`}
                className="pa-target-picker-plot-card"
                data-selected={selected === String(idx)}
                data-testid="target-picker-card"
                aria-label={`card ${idx + 1}`}
                onClick={() => setSelected(String(idx))}
              >
                <img src="/cards/backs/plot.svg" alt="" aria-hidden="true" />
              </button>
            ))}
          </div>
        )}

        <div className="pa-target-picker-actions">
          <button className="pa-target-picker-cancel" onClick={onCancel}>
            Cancel
          </button>
          <button
            className="pa-target-picker-confirm"
            disabled={selected === null}
            onClick={() => selected !== null && onPick(selected)}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
