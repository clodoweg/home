/**
 * SettingsScreen — The account, the theme, what the app shows (rooms, temperature sensors,
 * blocks), the comfort and alert thresholds, the alert categories (admins) and logout.
 */
import { useMemo, type ReactNode } from 'react';

import { BackLink } from '../../components/kit/BackLink';
import { ScreenTitle } from '../../components/kit/ScreenTitle';
import { Section } from '../../components/kit/Surface';
import { Segmented } from '../../components/kit/Segmented';
import { Switch } from '../../components/kit/Switch';
import { useTheme, type ThemePreference } from '../../context/ThemeContext';
import { useUserProfile } from '../../context/UserContext';
import { useWidgetPreferences } from '../../context/WidgetPreferencesContext';
import { useHAData } from '../../hooks/useHAData';
import { settingsLists } from '../../lib/settings-lists';
import { useAppAuth } from '../../utils/test-auth';
import { routeHref } from '../routes';
import { useAccess } from '../useAccess';
import { AlertCategories } from './settings/AlertCategories';
import { ThresholdsTab } from './settings/ThresholdsTab';

const THEMES: readonly { value: ThemePreference; label: string }[] = [
  { value: 'light', label: 'Clair' },
  { value: 'dark', label: 'Sombre' },
  { value: 'auto', label: 'Auto' },
];

/** Names of the blocks a user can hide, as the screens show them. */
const WIDGET_LABELS: Record<string, string> = {
  lights: 'Lumières',
  temperature: 'Températures',
  climate: 'Climatisation',
  weather: 'Météo',
  plugs: 'Prises',
  electricity: 'Électricité',
  gas: 'Gaz',
  water: 'Eau',
  alarm: 'Alarme',
  arlo: 'Caméras',
  feeder: 'Distributeur de croquettes',
  fountain: 'Fontaine',
  spa: 'Spa',
  washing_machine: 'Lave-linge',
  bambu_lab: 'Imprimante 3D',
};

/** A list that opens under its summary row (« Pièces affichées, 6 sur 7 »). */
const Disclosure = ({
  title,
  summary,
  testId,
  children,
}: {
  title: string;
  summary: string;
  testId: string;
  children: ReactNode;
}) => (
  <details data-testid={testId} className="group rounded-row bg-surface">
    <summary className="flex min-h-16 cursor-pointer list-none items-center justify-between gap-3 px-4 [&::-webkit-details-marker]:hidden">
      <span>
        <span className="block font-semibold">{title}</span>
        <span className="block text-sm text-muted">{summary}</span>
      </span>
      <span aria-hidden="true" className="text-muted transition-transform group-open:rotate-90">
        ›
      </span>
    </summary>
    <div className="flex flex-col border-t border-line">{children}</div>
  </details>
);

/** One row with its switch, inside a disclosure. */
const SwitchRow = ({
  label,
  detail,
  checked,
  onChange,
}: {
  label: string;
  detail?: string;
  checked: boolean;
  onChange: () => void;
}) => (
  <div className="flex min-h-14 items-center justify-between gap-3 px-4">
    <span className="min-w-0">
      <span className="block truncate">{label}</span>
      {detail && <span className="block truncate text-xs text-muted">{detail}</span>}
    </span>
    <Switch checked={checked} onChange={onChange} label={label} />
  </div>
);

const shownOf = (shown: number, total: number) => `${shown} sur ${total}`;

/**
 * The settings screen.
 *
 * @returns The screen.
 */
export const SettingsScreen = () => {
  const { user, isAdmin, profile } = useUserProfile();
  const { preference, setPreference } = useTheme();
  const { signOut } = useAppAuth();
  const { availableWidgets } = useAccess();
  const { data } = useHAData();
  const {
    roomOrder,
    floorOrder,
    tempThresholds,
    isRoomHidden,
    isSensorHidden,
    isWidgetHidden,
    toggleRoomVisibility,
    toggleSensorVisibility,
    toggleWidgetVisibility,
  } = useWidgetPreferences();
  const lists = useMemo(
    () =>
      settingsLists({
        lights: data?.lights ?? [],
        sensors: data?.sensors ?? [],
        metadata: data?.metadata ?? {},
        roomOrder,
        floorOrder,
      }),
    [data, roomOrder, floorOrder],
  );
  const shownRooms = lists.rooms.filter((room) => !isRoomHidden(room)).length;
  const shownSensors = lists.sensors.filter((sensor) => !isSensorHidden(sensor.id)).length;
  const shownWidgets = availableWidgets.filter((id) => !isWidgetHidden(id)).length;
  const name = user?.fullName || user?.firstName || profile?.email || 'Mon compte';

  return (
    <div data-testid="settings-screen" className="flex flex-col gap-5 px-4 pb-6 xl:px-0">
      <BackLink href={routeHref({ screen: 'maison' })} label="Maison" />
      <ScreenTitle subtitle={isAdmin ? `${name}, administrateur` : name}>Réglages</ScreenTitle>

      <Section title="Apparence">
        <Segmented
          label="Thème"
          options={THEMES}
          value={preference}
          onChange={setPreference}
          className="bg-surface"
        />
      </Section>

      <Section title="Ce que tu vois">
        <div className="flex flex-col gap-2">
          <Disclosure
            title="Pièces affichées"
            summary={shownOf(shownRooms, lists.rooms.length)}
            testId="settings-rooms"
          >
            {lists.rooms.map((room) => (
              <SwitchRow
                key={room}
                label={room}
                checked={!isRoomHidden(room)}
                onChange={() => toggleRoomVisibility(room)}
              />
            ))}
          </Disclosure>
          <Disclosure
            title="Capteurs de température"
            summary={shownOf(shownSensors, lists.sensors.length)}
            testId="settings-sensors"
          >
            {lists.sensors.map((sensor) => (
              <SwitchRow
                key={sensor.id}
                label={sensor.name}
                detail={sensor.name === sensor.area ? undefined : sensor.area}
                checked={!isSensorHidden(sensor.id)}
                onChange={() => toggleSensorVisibility(sensor.id)}
              />
            ))}
          </Disclosure>
          <Disclosure
            title="Blocs et appareils"
            summary={shownOf(shownWidgets, availableWidgets.length)}
            testId="settings-widgets"
          >
            {availableWidgets.map((id) => (
              <SwitchRow
                key={id}
                label={WIDGET_LABELS[id] ?? id}
                checked={!isWidgetHidden(id)}
                onChange={() => toggleWidgetVisibility(id)}
              />
            ))}
          </Disclosure>
        </div>
      </Section>

      <Section title="Confort et alertes">
        <div className="flex flex-col gap-2">
          <Disclosure
            title="Seuils de confort"
            summary={`Intérieur ${tempThresholds.tempIndoorMinOrange} à ${tempThresholds.tempIndoorMaxOrange}°`}
            testId="settings-thresholds"
          >
            <div className="p-3">
              <ThresholdsTab />
            </div>
          </Disclosure>
          {isAdmin && (
            <Disclosure
              title="Alertes reçues"
              summary="Ce qui arrive dans la cloche et en notification"
              testId="settings-alerts"
            >
              <div className="p-3">
                <AlertCategories />
              </div>
            </Disclosure>
          )}
        </div>
      </Section>

      <button
        type="button"
        data-testid="settings-logout"
        onClick={() => void signOut()}
        className="min-h-14 rounded-block bg-surface px-4 text-left font-semibold text-danger"
      >
        Se déconnecter
      </button>
    </div>
  );
};
