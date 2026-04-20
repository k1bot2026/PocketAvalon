/* eslint-disable react-refresh/only-export-components */
import { createContext, useContext, useMemo, type ReactNode } from 'react';
import type { GameState, PlayerId } from '@/engine/types';
import type { ActionT } from '@/net/protocol';
import type { PrivatePayload } from '@/net/host';

export interface GameSessionCtx {
  state: GameState | null;
  myPlayerId: PlayerId | null;
  privatePayload: PrivatePayload | null;
  dispatch: (action: ActionT) => void;
  isHost: boolean;
}

const Ctx = createContext<GameSessionCtx | null>(null);

export interface GameSessionProviderProps {
  children: ReactNode;
  state: GameState | null;
  myPlayerId: PlayerId | null;
  privatePayload: PrivatePayload | null;
  dispatch: (action: ActionT) => void;
  isHost: boolean;
}

export function GameSessionProvider({
  children, state, myPlayerId, privatePayload, dispatch, isHost,
}: GameSessionProviderProps) {
  const value = useMemo<GameSessionCtx>(
    () => ({ state, myPlayerId, privatePayload, dispatch, isHost }),
    [state, myPlayerId, privatePayload, dispatch, isHost],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useGameSession(): GameSessionCtx {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error('useGameSession must be used within <GameSessionProvider>');
  return ctx;
}
