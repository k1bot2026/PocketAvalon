import { Waiting } from '@/ui/screens/Waiting';
import { GameSessionProvider } from './GameSessionProvider';
import { SessionShell } from './SessionShell';
import { useClientRoom, type MeInfo } from './useClientRoom';

export interface ClientSessionProps {
  me: MeInfo;
  roomCode: string;
  onLeave: () => void;
}

export function ClientSession({ me, roomCode, onLeave }: ClientSessionProps) {
  const room = useClientRoom(me, roomCode);

  if (!room.state) {
    return (
      <Waiting
        roomCode={roomCode}
        players={room.connected ? [me] : []}
        targetCount={0}
        isHost={false}
        connecting={!room.connected}
        onLeave={onLeave}
      />
    );
  }

  return (
    <GameSessionProvider
      state={room.state}
      myPlayerId={me.id}
      privatePayload={room.privatePayload}
      dispatch={room.dispatch}
      isHost={false}
      lastPublicPlot={room.lastPublicPlot}
      clearPublicPlot={room.clearPublicPlot}
    >
      <SessionShell />
    </GameSessionProvider>
  );
}
