import { GameSessionProvider } from './session/GameSessionProvider';
import { SessionShell } from './session/SessionShell';
import { ToastProvider } from './hooks/useToast';

export default function App() {
  return (
    <ToastProvider>
      <GameSessionProvider>
        <SessionShell />
      </GameSessionProvider>
    </ToastProvider>
  );
}
