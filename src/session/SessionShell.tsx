import { useGameSession } from './GameSessionProvider';

export function SessionShell() {
  const { state, myPlayerId } = useGameSession();

  if (!state) {
    return <div className="pa-session-empty">Waiting for session…</div>;
  }

  return (
    <div className="pa-session-shell" data-phase={state.phase}>
      <div className="pa-session-status">Phase: {state.phase}</div>
      {myPlayerId ? <div className="pa-session-me">You are {myPlayerId}</div> : null}
    </div>
  );
}
