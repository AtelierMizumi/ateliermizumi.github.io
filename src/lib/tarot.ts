/** Number of arcana the Makoto embed can show on its tarot card (Pp2001, social link screen). */
export const ARCANA_COUNT = 22;

/** Clamp a submenu row index into the arcana range; anything unusable maps to the first card. */
export function clampTarotIndex(value: unknown, count: number = ARCANA_COUNT): number {
  const whole = typeof value === 'number' && Number.isFinite(value) ? Math.floor(value) : 0;
  return Math.min(Math.max(whole, 0), count - 1);
}
