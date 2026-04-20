import { useState } from 'react';
import type { GameConfig } from '@/engine/types';
import { HostSetup } from '@/ui/screens/HostSetup';
import { Waiting } from '@/ui/screens/Waiting';
import { GameSessionProvider } from './GameSessionProvider';
import { SessionShell } from './SessionShell';
import { useHostRoom, type MeInfo } from './useHostRoom';

export interface HostSessionProps {
  me: MeInfo;
  onLeave: () => void;
}

export function HostSession({ me, onLeave }: HostSessionProps) {
  const room = useHostRoom(me);
  const [config, setConfig] = useState<GameConfig | null>(null);

  if (!config) {
    void onLeave; // future: wire a Back button
    return <HostSetup onStart={setConfig} />;
  }

  if (!room.state) {
    return (
      <Waiting
        roomCode={room.roomCode}
        players={room.roster}
        targetCount={config.playerCount}
        isHost={true}
        onStart={() => {
          try { room.startGame(config); }
          catch (e) { console.warn('start failed', e); }
        }}
      />
    );
  }

  return (
    <GameSessionProvider
      state={room.state}
      myPlayerId={me.id}
      privatePayload={room.privatePayload}
      dispatch={room.dispatch}
      isHost={true}
    >
      <SessionShell />
    </GameSessionProvider>
  );
}
