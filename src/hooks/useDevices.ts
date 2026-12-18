/** useDevices — The spa, washing machine, 3D printer and plugs, with the spa setpoint and the plug switches. */
import { useCallback, useMemo } from 'react';

import { SPA_ENTITIES } from '../constants/entities';
import { summarizeHome, type HomeSummary } from '../lib/home-summary';
import { useHAData } from './useHAData';
import { useHAState } from './useHAState';
import { useHeldValue } from './useHeldValue';

/** The spa heater reports a new setpoint slowly: the chosen one is shown meanwhile. */
const SPA_HOLD_MS = 15_000;
const EMPTY: never[] = [];

type Plug = NonNullable<HomeSummary['plugs']>[number];

/**
 * Devices as the home summary reads them (null when the house does not report one), the plugs
 * with their optimistic state, and the actions of the devices screen.
 *
 * @returns Spa (setpoint held after a change), washer, printer, plugs, `setSpaTarget` and `togglePlug`.
 */
export function useDevices() {
  const { data } = useHAData();
  const { getEffectiveValue, performAction } = useHAState();
  const [heldTarget, holdTarget] = useHeldValue<number>(SPA_HOLD_MS);
  const all = data?.all ?? EMPTY;
  const summary = useMemo(
    () =>
      summarizeHome({
        all,
        lights: EMPTY,
        weather: EMPTY,
        metadata: {},
        isRoomHidden: () => false,
      }),
    [all],
  );
  const climate = all.find((entity) => entity.entity_id === SPA_ENTITIES.climate);
  const spa = summary.spa && { ...summary.spa, target: heldTarget ?? summary.spa.target };

  const setSpaTarget = useCallback(
    (next: number) => {
      if (!climate) return;
      holdTarget(next);
      void performAction(
        climate,
        'climate',
        'set_temperature',
        { temperature: next },
        climate.state,
      );
    },
    [climate, holdTarget, performAction],
  );

  const plugs =
    summary.plugs?.map((plug): Plug => ({
      ...plug,
      on: getEffectiveValue(plug.entity) === 'on',
    })) ?? null;

  const togglePlug = useCallback(
    (plug: Plug) =>
      void performAction(
        plug.entity,
        'switch',
        plug.on ? 'turn_off' : 'turn_on',
        {},
        plug.on ? 'off' : 'on',
      ),
    [performAction],
  );

  return { spa, washer: summary.washer, printer: summary.printer, plugs, setSpaTarget, togglePlug };
}
