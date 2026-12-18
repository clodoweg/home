/** feeder-records.test — Portions per day over the last days. */
import { describe, expect, it } from 'vitest';

import type { PetkitRecord } from '../../services/api';
import { isFeedEvent, mergeRecords, rationsPerDay } from './feeder-records';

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

describe('isFeedEvent', () => {
  it('keeps feed events (types 4 and 5) only', () => {
    expect(isFeedEvent({ type: 4 } as PetkitRecord)).toBe(true);
    expect(isFeedEvent({ type: 5 } as PetkitRecord)).toBe(true);
    expect(isFeedEvent({ type: 6 } as PetkitRecord)).toBe(false);
  });
});

describe('mergeRecords', () => {
  it('puts the newest first and drops an event sent twice', () => {
    const early = { ...meal('2026-12-18T08:00:00', 1), id: 'a' } as PetkitRecord;
    const late = { ...meal('2026-12-18T09:00:00', 1), eventId: 'b' } as PetkitRecord;
    const anonymous = meal('2026-12-18T07:00:00', 1);
    expect(mergeRecords([late], [early, late, anonymous])).toEqual([late, early, anonymous]);
  });
});
