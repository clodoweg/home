/** feeder-records.test — Portions per day over the last days. */
import { describe, expect, it } from 'vitest';

import type { PetkitRecord } from '../../services/api';
import { rationsPerDay } from './feeder-records';

const meal = (date: string, amount: number) =>
  ({
    type: 5,
    deviceId: 1,
    time: new Date(date).getTime() / 1000,
    amount1: amount,
  }) as PetkitRecord;

describe('rationsPerDay', () => {
  it('totals each day, oldest first, and leaves out meals later today', () => {
    const now = new Date('2026-12-18T12:00:00').getTime();
    const events = [
      meal('2026-12-16T08:00:00', 2),
      meal('2026-12-16T18:00:00', 1),
      meal('2026-12-18T08:00:00', 3),
      meal('2026-12-18T19:00:00', 4),
    ];
    expect(rationsPerDay(events, now, 3)).toEqual([3, 0, 3]);
  });
});
