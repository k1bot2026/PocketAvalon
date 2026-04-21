export type StrategyAttempt<T> = () => Promise<{ ok: true; room: T } | { ok: false }>;

export async function tryStrategiesInOrder<T>(
  strategies: StrategyAttempt<T>[],
  _timeoutMs: number,
): Promise<{ ok: true; room: T } | { ok: false }> {
  for (const strategy of strategies) {
    const result = await strategy();
    if (result.ok) return result;
  }
  return { ok: false };
}
