export type HapticKind = 'tap' | 'success' | 'warn';

const PATTERNS: Record<HapticKind, number | number[]> = {
  tap: 15,
  success: [20, 40, 20],
  warn: [50, 30, 50],
};

export function haptic(kind: HapticKind = 'tap'): void {
  if (typeof navigator === 'undefined' || !navigator.vibrate) return;
  navigator.vibrate(PATTERNS[kind]);
}
