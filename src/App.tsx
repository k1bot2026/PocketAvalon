import { useState } from 'react';
import { ToastProvider } from './hooks/useToast';
import { Lobby } from './ui/screens/Lobby';
import { HostSession } from './session/HostSession';
import { ClientSession } from './session/ClientSession';
import { InstallPrompt } from './ui/primitives/InstallPrompt';
import { ToastLayer } from './ui/primitives/Toast';
import type { MeInfo } from './session/useHostRoom';

type View =
  | { kind: 'lobby' }
  | { kind: 'host'; me: MeInfo }
  | { kind: 'client'; me: MeInfo; roomCode: string };

export default function App() {
  const [view, setView] = useState<View>({ kind: 'lobby' });

  return (
    <ToastProvider>
      {view.kind === 'lobby' && (
        <Lobby
          onHost={(me) => setView({ kind: 'host', me })}
          onJoin={(roomCode, me) => setView({ kind: 'client', me, roomCode })}
        />
      )}
      {view.kind === 'host' && (
        <HostSession me={view.me} onLeave={() => setView({ kind: 'lobby' })} />
      )}
      {view.kind === 'client' && (
        <ClientSession me={view.me} roomCode={view.roomCode} onLeave={() => setView({ kind: 'lobby' })} />
      )}
      <ToastLayer />
      <InstallPrompt />
    </ToastProvider>
  );
}
