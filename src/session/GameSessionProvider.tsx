/* eslint-disable react-refresh/only-export-components */
import {
  createContext, useCallback, useContext, useMemo, useState,
  type ReactNode,
} from 'react';
import type { GameState, PlayerId } from '@/engine/types';
import type { ActionT } from '@/net/protocol';
import type { Host, PrivatePayload } from '@/net/host';
import type { Client } from '@/net/client';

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
  initialState?: GameState | null;
  myPlayerId?: PlayerId | null;
  host?: Host | null;
  client?: Client | null;
}

export function GameSessionProvider(props: GameSessionProviderProps) {
  const [state, setState] = useState<GameState | null>(props.initialState ?? null);
  const [privatePayload] = useState<PrivatePayload | null>(null);
  const [myPlayerId] = useState<PlayerId | null>(props.myPlayerId ?? null);

  const host = props.host ?? null;
  const client = props.client ?? null;
  const isHost = host != null;

  const dispatch = useCallback((action: ActionT) => {
    if (host) {
      host.applyLocalAction(action);
      setState(host.getState());
      return;
    }
    client?.dispatch(action);
  }, [host, client]);

  const value = useMemo<GameSessionCtx>(
    () => ({ state, myPlayerId, privatePayload, dispatch, isHost }),
    [state, myPlayerId, privatePayload, dispatch, isHost],
  );

  return <Ctx.Provider value={value}>{props.children}</Ctx.Provider>;
}

export function useGameSession(): GameSessionCtx {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error('useGameSession must be used within <GameSessionProvider>');
  return ctx;
}
