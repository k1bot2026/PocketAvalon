import { useState } from 'react';
import type { GameConfig } from '@/engine/types';
import { HostSetup } from '@/ui/screens/HostSetup';
import { Waiting } from '@/ui/screens/Waiting';
import { buildJoinUrl } from '@/net/room';
import { GameSessionProvider } from './GameSessionProvider';
import { SessionShell } from './SessionShell';
import { useHostRoom, type MeInfo } from './useHostRoom';

export interface HostSessionProps {
  me: MeInfo;
  onLeave: () => void;
}

export function HostSession({ me, onLeave }: HostSessionProps) {
  const seedOverride = typeof window !== 'undefined'
    ? (() => { const v = new URLSearchParams(window.location.search).get('seed'); return v ? (parseInt(v, 10) >>> 0) : undefined; })()
    : undefined;
  const room = useHostRoom(me, undefined, seedOverride);
  const [config, setConfig] = useState<GameConfig | null>(null);

  if (!config) {
    return <HostSetup onStart={setConfig} onBack={onLeave} />;
  }

  if (!room.state) {
    return (
      <Waiting
        roomCode={room.roomCode}
        joinUrl={buildJoinUrl(room.roomCode)}
        players={room.roster}
        targetCount={config.playerCount}
        isHost={true}
        onStart={() => {
          try { room.startGame(config); }
          catch (e) { console.warn('start failed', e); }
        }}
        onLeave={onLeave}
        onAddBot={room.addBot}
        onFillBots={() => room.fillBots(config.playerCount)}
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
      onPlayAgain={() => {
        room.resetGame();
        setConfig(null);
      }}
      lastPublicPlot={room.lastPublicPlot}
      clearPublicPlot={room.clearPublicPlot}
    >
      <SessionShell />
    </GameSessionProvider>
  );
}
