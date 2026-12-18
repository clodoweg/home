/** energy-supply tests — 30 days ending on the last reading, unknown days, month cost. */
import { describe, expect, it } from 'vitest';

import { supplyMonth } from './energy-supply';

describe('supplyMonth', () => {
  it('ends on the last day read and leaves unread days and estimates out', () => {
    const result = supplyMonth(
      [
        { date: '2026-12-01', value: 10 },
        { date: '2026-12-02', value: 0 },
        { date: '2026-12-03', value: 30, isEstimate: true },
        { date: '2026-11-30', value: 20 },
        { date: '2026-12-04', value: 0 },
      ],
      (day) => (day.startsWith('2026-12') ? 2 : 100),
    );
    expect(result).toMatchObject({ from: '2026-11-02', to: '2026-12-01', average: 15 });
    expect(result?.last30).toHaveLength(30);
    expect(result?.last30.slice(-2)).toEqual([20, 10]);
    expect(result?.last30[0]).toBeNull();
    // December only, at December's price.
    expect(result?.monthCost).toBe(20);
  });

  it('is null without any reading', () => {
    expect(supplyMonth([{ date: '2026-12-01', value: 0 }], () => 1)).toBeNull();
  });
});
