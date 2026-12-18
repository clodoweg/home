/** useAlarmControl — The house alarm: its mode (away, night, off), its status, whether the user may change it, and the action that does. */
import { useCallback } from 'react';

import { useUserProfile } from '../context/UserContext';
import {
  alarmModeOf,
  alarmStatusOf,
  serviceForMode,
  stateForMode,
  type AlarmMode,
  type AlarmStatus,
} from '../lib/alarm-modes';
import { useHAData } from './useHAData';
import { useHAState } from './useHAState';

/**
 * The first alarm Home Assistant reports (none for an account it is not shared with), its mode
 * and status, and a setter that shows the new mode at once and rolls back with a toast on failure.
 * `canControl` is false when the back would refuse the action (no alarm right) or the panel is
 * out of reach: the UI then shows the alarm without its controls.
 *
 * @returns The alarm entity, its mode, status, whether it may be changed, and the mode setter.
 */
export function useAlarmControl() {
  const { canControlAlarm } = useUserProfile();
  const { data } = useHAData();
  const { performAction } = useHAState();
  const alarm = data?.alarms[0];
  const mode: AlarmMode = alarm ? alarmModeOf(alarm.state) : 'off';
  const status: AlarmStatus = alarm ? alarmStatusOf(alarm.state) : 'normal';
  const canControl = Boolean(canControlAlarm) && status !== 'unavailable';

  const setMode = useCallback(
    (next: AlarmMode) => {
      if (!alarm || !canControl) return;
      void performAction(
        alarm,
        'alarm_control_panel',
        serviceForMode(next),
        {},
        stateForMode(next),
      );
    },
    [alarm, canControl, performAction],
  );

  return { alarm, mode, status, canControl, setMode };
}
