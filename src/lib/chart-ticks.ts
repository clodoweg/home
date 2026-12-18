/** chart-ticks — Round values for a chart's vertical axis. */

const STEPS = [0.5, 1, 2, 5, 10, 20, 50];

/**
 * Three or four round ticks covering `min`..`max` (and the domain they span), so an axis reads
 * « 18°, 20°, 22° » rather than « 18,3°, 20,7° ».
 *
 * @param min - Lowest value to show.
 * @param max - Highest value to show.
 * @returns The ticks, lowest first; the first and last are the axis bounds.
 */
export function niceTicks(min: number, max: number): number[] {
  const span = Math.max(max - min, 0.5);
  const step = STEPS.find((candidate) => span / candidate <= 3) ?? STEPS[STEPS.length - 1];
  const low = Math.floor(min / step) * step;
  const high = Math.max(Math.ceil(max / step) * step, low + step);
  const ticks: number[] = [];
  for (let tick = low; tick <= high + step / 2; tick += step) ticks.push(Number(tick.toFixed(1)));
  return ticks;
}
