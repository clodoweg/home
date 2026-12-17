/** useAlarmControl — The house alarm: its mode (away, night, off) and the action that changes it. */
import { useCallback } from 'react';

import { alarmModeOf, serviceForMode, stateForMode, type AlarmMode } from '../lib/alarm-modes';
import { useHAData } from './useHAData';
import { useHAState } from './useHAState';

/**
 * The first alarm Home Assistant reports (none for an account it is not shared with), its mode,
 * and a setter that shows the new mode at once and rolls back with a toast on failure.
 *
 * @returns The alarm entity, its mode and the mode setter.
 */
export function useAlarmControl() {
  const { data } = useHAData();
  const { performAction } = useHAState();
  const alarm = data?.alarms[0];
  const mode: AlarmMode = alarm ? alarmModeOf(alarm.state) : 'off';

  const setMode = useCallback(
    (next: AlarmMode) => {
      if (!alarm) return;
      void performAction(
        alarm,
        'alarm_control_panel',
        serviceForMode(next),
        {},
        stateForMode(next),
      );
    },
    [alarm, performAction],
  );

  return { alarm, mode, setMode };
}
