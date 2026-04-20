import { useEffect, useState } from 'react';
import { Button } from './Button';
import './InstallPrompt.css';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

const DISMISSED_KEY = 'pocketavalon:install-dismissed';

type InitialState =
  | { kind: 'hidden' }
  | { kind: 'listening' }
  | { kind: 'ios-hint' };

function detectInitialState(): InitialState {
  if (typeof window === 'undefined') return { kind: 'hidden' };
  try {
    if (localStorage?.getItem?.(DISMISSED_KEY) === '1') return { kind: 'hidden' };
  } catch { /* no storage */ }
  if (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) {
    return { kind: 'hidden' };
  }
  const ua = typeof navigator !== 'undefined' ? navigator.userAgent : '';
  const isIos = /iPhone|iPad|iPod/.test(ua) && !/CriOS|FxiOS/.test(ua);
  if (isIos) return { kind: 'ios-hint' };
  return { kind: 'listening' };
}

export function InstallPrompt() {
  const [initial] = useState(detectInitialState);
  const [event, setEvent] = useState<BeforeInstallPromptEvent | null>(null);
  const [dismissed, setDismissed] = useState(initial.kind === 'hidden');

  useEffect(() => {
    if (initial.kind !== 'listening') return;
    const handler = (e: Event) => {
      e.preventDefault();
      setEvent(e as BeforeInstallPromptEvent);
    };
    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, [initial.kind]);

  const dismiss = () => {
    try { localStorage?.setItem?.(DISMISSED_KEY, '1'); } catch { /* no storage */ }
    setEvent(null);
    setDismissed(true);
  };

  if (dismissed) return null;
  const showIos = initial.kind === 'ios-hint';
  if (!event && !showIos) return null;

  return (
    <div className="pa-install" role="region" aria-label="Install PocketAvalon">
      <div className="pa-install-text">
        {showIos
          ? 'Tap Share, then "Add to Home Screen" for a fullscreen app experience.'
          : 'Install PocketAvalon for a fullscreen app experience.'}
      </div>
      <div className="pa-install-actions">
        {event && (
          <Button
            size="md"
            variant="primary"
            onClick={async () => {
              await event.prompt();
              const choice = await event.userChoice;
              if (choice.outcome === 'accepted') dismiss();
              else setEvent(null);
            }}
          >
            Install
          </Button>
        )}
        <Button size="md" variant="ghost" onClick={dismiss}>
          Not now
        </Button>
      </div>
    </div>
  );
}
