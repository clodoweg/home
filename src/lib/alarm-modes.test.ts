/** alarm-modes tests — the three alarm modes read from Home Assistant states, and the service of each. */
import { describe, expect, it } from 'vitest';

import { alarmModeOf, serviceForMode, stateForMode } from './alarm-modes';

describe('alarmModeOf', () => {
  it.each([
    ['armed_away', 'away'],
    ['arming', 'away'],
    ['pending', 'away'],
    ['triggered', 'away'],
    ['armed_home', 'night'],
    ['armed_night', 'night'],
    ['disarmed', 'off'],
    ['unavailable', 'off'],
    ['quelque-chose', 'off'],
  ])('reads %s as %s', (state, mode) => {
    expect(alarmModeOf(state)).toBe(mode);
  });
});

describe('serviceForMode', () => {
  it('names the service and the state of each mode', () => {
    expect(serviceForMode('away')).toBe('alarm_arm_away');
    expect(serviceForMode('night')).toBe('alarm_arm_night');
    expect(serviceForMode('off')).toBe('alarm_disarm');
    expect(stateForMode('away')).toBe('armed_away');
    expect(stateForMode('night')).toBe('armed_night');
    expect(stateForMode('off')).toBe('disarmed');
  });
});
