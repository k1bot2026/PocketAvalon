interface LandingProps {
  onHost: () => void;
  onJoin: () => void;
}

export function Landing({ onHost, onJoin }: LandingProps) {
  return (
    <div style={{ padding: '32px', textAlign: 'center' }}>
      <h1>PocketAvalon</h1>
      <p>Landing page (filled in Task 5.2)</p>
      <button onClick={onHost} style={{ marginRight: '12px' }}>Start spelen</button>
      <button onClick={onJoin}>Meedoen met code</button>
    </div>
  );
}
