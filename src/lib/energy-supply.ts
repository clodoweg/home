/** energy-supply — The 30-day figures of one supply (electricity, gas, water) on the energy screen. */
import { format, parseISO, subDays } from 'date-fns';

/** One day as the supplies give it; an estimate (GRDF) is not a reading. */
interface SupplyDay {
  date: string;
  value: number;
  isEstimate?: boolean;
}

/** What the energy screen shows beyond the week figures of `summarizeEnergy`. */
export interface SupplyMonth {
  /** The 30 days ending on the last day read, oldest first; null = not read (0 or estimate). */
  last30: (number | null)[];
  /** First and last of those days (`yyyy-MM-dd`). */
  from: string;
  to: string;
  /** Mean of the days read among the 30; null when none. */
  average: number | null;
  /** Cost of the days read in the month of the last day, consumption part only. */
  monthCost: number;
}

const DAYS = 30;

/**
 * The last 30 days of a supply and the cost of its current month. A day at 0 is a day not read
 * yet (Suez, Enedis) and an estimate is left out (GRDF): both are unknown, never zero.
 *
 * @param days - Daily values in the supply's unit, any order.
 * @param priceOf - Price of one unit on a day (`yyyy-MM-dd`).
 * @returns The figures, or null without any day read.
 */
export function supplyMonth(
  days: readonly SupplyDay[],
  priceOf: (day: string) => number,
): SupplyMonth | null {
  const read = new Map(
    days.filter((day) => day.value > 0 && !day.isEstimate).map((day) => [day.date, day.value]),
  );
  if (read.size === 0) return null;
  const to = [...read.keys()].sort().at(-1) as string;
  const end = parseISO(to);
  const dates = Array.from({ length: DAYS }, (_, index) =>
    format(subDays(end, DAYS - 1 - index), 'yyyy-MM-dd'),
  );
  const last30 = dates.map((date) => read.get(date) ?? null);
  const known = last30.filter((value): value is number => value !== null);
  const month = to.slice(0, 7);
  const monthCost = [...read.entries()]
    .filter(([date]) => date.startsWith(month))
    .reduce((sum, [date, value]) => sum + value * priceOf(date), 0);
  return {
    last30,
    from: dates[0],
    to,
    average: known.length > 0 ? known.reduce((sum, value) => sum + value, 0) / known.length : null,
    monthCost,
  };
}
