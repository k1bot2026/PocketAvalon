import { GameSessionProvider } from './session/GameSessionProvider';
import { SessionShell } from './session/SessionShell';

export default function App() {
  return (
    <GameSessionProvider>
      <SessionShell />
    </GameSessionProvider>
  );
}
