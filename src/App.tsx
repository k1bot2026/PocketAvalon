import { GameSessionProvider } from './session/GameSessionProvider';
import { SessionShell } from './session/SessionShell';
import { ToastProvider } from './hooks/useToast';
import { InstallPrompt } from './ui/primitives/InstallPrompt';

export default function App() {
  return (
    <ToastProvider>
      <GameSessionProvider>
        <SessionShell />
        <InstallPrompt />
      </GameSessionProvider>
    </ToastProvider>
  );
}
