/** chart-ticks tests — round axis bounds and steps. */
import { describe, expect, it } from 'vitest';

import { niceTicks } from './chart-ticks';

describe('niceTicks', () => {
  it('rounds a temperature range to whole steps around it', () => {
    expect(niceTicks(18.3, 21.7)).toEqual([18, 20, 22]);
  });

  it('uses tens for humidity', () => {
    expect(niceTicks(41, 63)).toEqual([40, 50, 60, 70]);
  });

  it('opens a flat series to one step', () => {
    expect(niceTicks(20, 20)).toEqual([20, 20.5]);
  });

  it('keeps its largest step for a very wide range', () => {
    expect(niceTicks(0, 200)).toEqual([0, 50, 100, 150, 200]);
  });
});
