import { useEffect, useState } from 'react';
import { ToastProvider } from './hooks/useToast';
import { Landing } from './ui/screens/Landing';
import { Lobby } from './ui/screens/Lobby';
import { HostSession } from './session/HostSession';
import { ClientSession } from './session/ClientSession';
import { InstallPrompt } from './ui/primitives/InstallPrompt';
import { ToastLayer } from './ui/primitives/Toast';
import type { MeInfo } from './session/useHostRoom';

type Route = 'landing' | 'play';
type View =
  | { kind: 'lobby' }
  | { kind: 'host'; me: MeInfo }
  | { kind: 'client'; me: MeInfo; roomCode: string };

function parseRoute(pathname: string): Route {
  if (pathname === '/play' || pathname.startsWith('/play?')) return 'play';
  return 'landing';
}

function parseInitialRoom(search: string): string | null {
  const p = new URLSearchParams(search);
  return p.get('room');
}

export default function App() {
  const [route, setRoute] = useState<Route>(() =>
    typeof window !== 'undefined' ? parseRoute(window.location.pathname) : 'landing'
  );
  const [view, setView] = useState<View>({ kind: 'lobby' });

  useEffect(() => {
    const handle = () => setRoute(parseRoute(window.location.pathname));
    window.addEventListener('popstate', handle);
    return () => window.removeEventListener('popstate', handle);
  }, []);

  const navigateTo = (r: Route) => {
    const url = r === 'landing' ? '/' : '/play';
    window.history.pushState({}, '', url);
    setRoute(r);
  };

  if (route === 'landing') {
    return (
      <ToastProvider>
        <Landing
          onHost={() => navigateTo('play')}
          onJoin={() => navigateTo('play')}
        />
        <ToastLayer />
      </ToastProvider>
    );
  }

  const initialRoomCode = typeof window !== 'undefined'
    ? parseInitialRoom(window.location.search)
    : null;

  return (
    <ToastProvider>
      {view.kind === 'lobby' && (
        <Lobby
          initialRoomCode={initialRoomCode}
          onHost={(me) => setView({ kind: 'host', me })}
          onJoin={(roomCode, me) => setView({ kind: 'client', me, roomCode })}
        />
      )}
      {view.kind === 'host' && (
        <HostSession me={view.me} onLeave={() => { setView({ kind: 'lobby' }); navigateTo('landing'); }} />
      )}
      {view.kind === 'client' && (
        <ClientSession me={view.me} roomCode={view.roomCode} onLeave={() => { setView({ kind: 'lobby' }); navigateTo('landing'); }} />
      )}
      <ToastLayer />
      <InstallPrompt />
    </ToastProvider>
  );
}
