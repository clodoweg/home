/** useAccess — What the signed-in user may see: visible widgets (rights, hidden ones) and the tabs and screens they open. */
import { useMemo } from 'react';

import { useUserProfile } from '../context/UserContext';
import { useWidgetPreferences } from '../context/WidgetPreferencesContext';
import { useHAData } from '../hooks/useHAData';
import { visibleTabs, type Screen } from './routes';

/** Every widget id the preferences know (`hiddenWidgets`), one per thing the app shows. */
const WIDGET_IDS = [
  'lights',
  'temperature',
  'climate',
  'weather',
  'plugs',
  'electricity',
  'gas',
  'water',
  'alarm',
  'arlo',
  'feeder',
  'fountain',
  'spa',
  'washing_machine',
  'bambu_lab',
] as const;

const DEVICE_WIDGETS = ['spa', 'washing_machine', 'bambu_lab', 'plugs'];
const ENERGY_WIDGETS = ['electricity', 'gas', 'water'];

/** Rights and visibility of the signed-in user. */
export interface Access {
  /** Widgets the user may see and has not hidden. */
  visibleWidgets: ReadonlySet<string>;
  /** Widgets the user may see, hidden ones included (the settings list them). */
  availableWidgets: readonly string[];
  /** Screens of the tab bar, in order. */
  tabs: Screen[];
  /** Whether a screen may be shown to this user. */
  canOpen: (screen: Screen) => boolean;
}

/**
 * Widgets and screens open to the signed-in user, by the same rules as the back: energy and
 * history with the history right, cameras with the cameras right, alerts for admins; a widget the
 * user hid, or whose device Home Assistant does not report (alarm, weather), is left out.
 *
 * @returns The user's access.
 */
export function useAccess(): Access {
  const { canAccessHistory, canAccessCameras, isAdmin } = useUserProfile();
  const { isWidgetHidden } = useWidgetPreferences();
  const { data } = useHAData();
  const hasAlarm = (data?.alarms.length ?? 0) > 0;
  const hasWeather = (data?.weather.length ?? 0) > 0;

  return useMemo(() => {
    const allowed: Record<string, boolean> = {
      electricity: canAccessHistory,
      gas: canAccessHistory,
      water: canAccessHistory,
      arlo: canAccessCameras,
      alarm: hasAlarm,
      weather: hasWeather,
    };
    const availableWidgets = WIDGET_IDS.filter((id) => allowed[id] !== false);
    const visibleWidgets = new Set<string>(availableWidgets.filter((id) => !isWidgetHidden(id)));
    const tabs = visibleTabs({
      history: canAccessHistory && ENERGY_WIDGETS.some((id) => visibleWidgets.has(id)),
      securityVisible: visibleWidgets.has('alarm') || visibleWidgets.has('arlo'),
      devicesVisible: DEVICE_WIDGETS.some((id) => visibleWidgets.has(id)),
    });
    const extra: Record<Screen, boolean> = {
      maison: true,
      piece: true,
      chat: visibleWidgets.has('feeder') || visibleWidgets.has('fountain'),
      historique: canAccessHistory,
      alertes: isAdmin,
      reglages: true,
      securite: tabs.includes('securite'),
      energie: tabs.includes('energie'),
      appareils: tabs.includes('appareils'),
    };
    return { visibleWidgets, availableWidgets, tabs, canOpen: (screen: Screen) => extra[screen] };
  }, [canAccessHistory, canAccessCameras, isAdmin, isWidgetHidden, hasAlarm, hasWeather]);
}
