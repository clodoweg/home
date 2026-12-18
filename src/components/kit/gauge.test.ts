/** gauge tests — level of a room from the pointer position on its gauge. */
import { describe, expect, it } from 'vitest';

import { levelFromPointer } from './gauge';

describe('levelFromPointer', () => {
  it('reads 0 at the left edge, 50 in the middle and 100 at the right edge', () => {
    expect(levelFromPointer(0, 200)).toBe(0);
    expect(levelFromPointer(100, 200)).toBe(50);
    expect(levelFromPointer(200, 200)).toBe(100);
  });

  it('clamps a pointer outside the gauge', () => {
    expect(levelFromPointer(-30, 200)).toBe(0);
    expect(levelFromPointer(260, 200)).toBe(100);
  });

  it('rounds to steps of 5', () => {
    expect(levelFromPointer(61, 200)).toBe(30);
    expect(levelFromPointer(66, 200)).toBe(35);
  });

  it('reads 0 on a gauge without width', () => {
    expect(levelFromPointer(10, 0)).toBe(0);
  });
});
