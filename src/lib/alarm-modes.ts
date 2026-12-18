/** alarm-modes — The three alarm modes the app offers (away, night, off), read from and written to Home Assistant. */

export type AlarmMode = 'away' | 'night' | 'off';

/** What the alarm is doing beyond its mode: sounding (or about to), out of reach, or neither. */
export type AlarmStatus = 'triggered' | 'unavailable' | 'normal';

/**
 * Status of an alarm state: `triggered` and `pending` (entry delay before the siren) are an
 * alert, `unavailable` and `unknown` mean Home Assistant cannot reach the panel.
 *
 * @param state - State of the `alarm_control_panel` entity.
 * @returns The status.
 */
export function alarmStatusOf(state: string): AlarmStatus {
  if (state === 'triggered' || state === 'pending') return 'triggered';
  if (state === 'unavailable' || state === 'unknown') return 'unavailable';
  return 'normal';
}

/**
 * Mode shown for an alarm state: arming, pending and triggered count as away (the house is being
 * protected); home and night as night; anything else as off.
 *
 * @param state - State of the `alarm_control_panel` entity.
 * @returns The mode.
 */
export function alarmModeOf(state: string): AlarmMode {
  if (['armed_away', 'arming', 'pending', 'triggered', 'armed_vacation'].includes(state)) {
    return 'away';
  }
  if (state === 'armed_night' || state === 'armed_home') return 'night';
  return 'off';
}

/**
 * Home Assistant service that sets a mode.
 *
 * @param mode - Wanted mode.
 * @returns The `alarm_control_panel` service.
 */
export function serviceForMode(
  mode: AlarmMode,
): 'alarm_arm_away' | 'alarm_arm_night' | 'alarm_disarm' {
  const services = {
    away: 'alarm_arm_away',
    night: 'alarm_arm_night',
    off: 'alarm_disarm',
  } as const;
  return services[mode];
}

/**
 * State shown at once (optimistically) when a mode is chosen.
 *
 * @param mode - Wanted mode.
 * @returns The `alarm_control_panel` state.
 */
export function stateForMode(mode: AlarmMode): string {
  return { away: 'armed_away', night: 'armed_night', off: 'disarmed' }[mode];
}
