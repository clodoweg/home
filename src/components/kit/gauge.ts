/** gauge — Level (0 to 100 %) read from where the finger is on a gauge. */

/**
 * Level under the pointer, in steps of 5, clamped to the gauge.
 *
 * @param x - Pointer position from the gauge's left edge, in px.
 * @param width - Width of the gauge, in px.
 * @returns The level, 0 to 100.
 */
export function levelFromPointer(x: number, width: number): number {
  if (width <= 0) return 0;
  const ratio = Math.min(1, Math.max(0, x / width));
  return Math.round((ratio * 100) / 5) * 5;
}
