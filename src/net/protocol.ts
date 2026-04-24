import { z } from 'zod';

const PlayerInfoSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  avatarColor: z.string().min(1),
});

export const ActionSchema = z.discriminatedUnion('type', [
  z.object({ type: z.literal('propose-team'), playerId: z.string(), team: z.array(z.string()).min(1) }),
  z.object({ type: z.literal('confirm-team'), playerId: z.string() }),
  z.object({ type: z.literal('team-vote'), playerId: z.string(), vote: z.enum(['approve', 'reject']) }),
  z.object({ type: z.literal('quest-vote'), playerId: z.string(), vote: z.enum(['success', 'fail']) }),
  z.object({ type: z.literal('assign-excalibur'), playerId: z.string(), holderId: z.string() }),
  z.object({ type: z.literal('excalibur-flip'), playerId: z.string(), targetId: z.string() }),
  z.object({ type: z.literal('lady-pick'), playerId: z.string(), targetId: z.string() }),
  z.object({ type: z.literal('use-magic-token'), playerId: z.string() }),
  z.object({ type: z.literal('assassinate'), playerId: z.string(), targetId: z.string() }),
  z.object({ type: z.literal('advance-night-beat'), playerId: z.string() }),
  z.object({ type: z.literal('confirm-role-reveal'), playerId: z.string() }),
  z.object({ type: z.literal('resolve-continue'), playerId: z.string() }),
  z.object({ type: z.literal('pause'), playerId: z.string() }),
  z.object({ type: z.literal('resume'), playerId: z.string() }),
  z.object({ type: z.literal('kick'), playerId: z.string(), targetId: z.string() }),
  z.object({ type: z.literal('set-disconnected'), playerId: z.string() }),
  z.object({ type: z.literal('set-reconnected'), playerId: z.string() }),
  z.object({ type: z.literal('plot-play'), playerId: z.string(), cardId: z.string(), targets: z.record(z.string(), z.string()) }),
  z.object({ type: z.literal('recruitment-guess'), playerId: z.string(), targetId: z.string() }),
  z.object({ type: z.literal('companion-quest-tally'), playerId: z.string(), result: z.enum(['success', 'fail']) }),
]);

export const ClientMessage = z.discriminatedUnion('type', [
  z.object({ type: z.literal('action'), action: ActionSchema }),
  z.object({ type: z.literal('join'), player: PlayerInfoSchema }),
  z.object({ type: z.literal('leave-room') }),
]);

const PrivatePayloadSchema = z.object({
  role: z.string(),
  observations: z.array(z.object({ beat: z.string(), playerIds: z.array(z.string()) })),
  canFail: z.boolean().optional(),
  isLadyHolder: z.boolean().optional(),
  isExcaliburHolder: z.boolean().optional(),
  isSorcerer: z.boolean().optional(),
  knownAssassinId: z.string().optional(),
});

export const HostMessage = z.discriminatedUnion('type', [
  z.object({ type: z.literal('welcome'), yourPlayerId: z.string() }),
  z.object({ type: z.literal('state'), state: z.any() }),
  z.object({ type: z.literal('private'), payload: PrivatePayloadSchema }),
  z.object({ type: z.literal('snapshot'), state: z.any() }),
  z.object({ type: z.literal('reject'), reason: z.string() }),
  z.object({ type: z.literal('host-migration'), newHostId: z.string() }),
  z.object({ type: z.literal('plot-public'), playerId: z.string(), cardId: z.string(), revealed: z.unknown() }),
  z.object({ type: z.literal('plot-private'), payload: z.unknown() }),
  z.object({ type: z.literal('presence'), roster: z.array(z.object({
    peerId: z.string(),
    playerId: z.string(),
  })) }),
]);

export type ActionT = z.infer<typeof ActionSchema>;
export type ClientMessageT = z.infer<typeof ClientMessage>;
export type HostMessageT = z.infer<typeof HostMessage>;
