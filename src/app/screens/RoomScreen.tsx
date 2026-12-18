/**
 * RoomScreen — One room: its lights (overall intensity, each lamp), its temperature over 24 h
 * against the comfort band, and its air conditioner when it has one.
 */
import { useEffect, useMemo } from 'react';

import { BackLink } from '../../components/kit/BackLink';
import { ScenePicker } from '../../components/kit/ScenePicker';
import { Segmented } from '../../components/kit/Segmented';
import { Stepper } from '../../components/kit/Stepper';
import { Section, Surface } from '../../components/kit/Surface';
import { useUserProfile } from '../../context/UserContext';
import { useWidgetPreferences } from '../../context/WidgetPreferencesContext';
import { ClimateChart, type ClimateSeries } from '../../components/kit/ClimateChart';
import { useHABatchHistory } from '../../hooks/useHABatchHistory';
import { useHAData } from '../../hooks/useHAData';
import { useHAState } from '../../hooks/useHAState';
import { useHouseTemperatures } from '../../hooks/useHouseTemperatures';
import { useNow } from '../../hooks/useNow';
import { useRoomLights } from '../../hooks/useRoomLights';
import { hourlyReadings } from '../../lib/hourly-readings';
import { climateOfRoom, hvacModeLabel } from '../../lib/room-climate';
import { roomSlug } from '../../lib/rooms';
import type { TemperatureSensorRow } from '../../lib/temperature-sensors';
import { cn } from '../../lib/utils';
import type { HAState } from '../../services/api';
import { routeHref } from '../routes';

const formatDegrees = (value: number) =>
  `${value.toLocaleString('fr-FR', { maximumFractionDigits: 1 })}°`;

const LEVEL_STEP = 10;

/**
 * Temperature and humidity series of a sensor for `ClimateChart`.
 *
 * @param temperature - Hourly temperatures.
 * @param humidity - Hourly humidity (empty without a humidity sensor).
 * @param band - Comfort band of the temperature.
 * @returns The series.
 */
export function climateSeries(
  temperature: number[],
  humidity: number[],
  band?: readonly [number, number],
): ClimateSeries[] {
  return [
    {
      label: 'Température',
      unit: '°',
      values: temperature,
      decimals: 1,
      colorClass: 'text-accent',
      band,
    },
    { label: 'Humidité', unit: '%', values: humidity, decimals: 0, colorClass: 'text-humidity' },
  ];
}

/** The room's sensor over the last 24 h, against the user's indoor comfort band. */
const TemperatureBlock = ({ row }: { row: TemperatureSensorRow }) => {
  const { canAccessHistory } = useUserProfile();
  const { tempThresholds } = useWidgetPreferences();
  const now = useNow();
  const ids = useMemo(
    () => (row.humId ? [row.tempId, row.humId] : [row.tempId]),
    [row.tempId, row.humId],
  );
  const { data: history } = useHABatchHistory({
    entityIds: ids,
    hours: 24,
    enabled: canAccessHistory,
  });
  const values = hourlyReadings(history?.[row.tempId], now);
  const humidity = row.humId ? hourlyReadings(history?.[row.humId], now) : [];
  const band = [tempThresholds.tempIndoorMinOrange, tempThresholds.tempIndoorMaxOrange] as const;
  const min = values.length > 0 ? Math.min(...values) : null;
  const max = values.length > 0 ? Math.max(...values) : null;

  return (
    <Surface title="Température" data-testid="room-temperature">
      <div className="flex items-baseline gap-4">
        <span className="text-[40px] font-extrabold tracking-[-0.03em]">
          {formatDegrees(row.temp)}
        </span>
        <span className="text-sm text-muted">
          {row.humidity !== null && <>humidité {Math.round(row.humidity)} %</>}
          {min !== null && max !== null && (
            <>
              <br />
              min {formatDegrees(min)}, max {formatDegrees(max)}
            </>
          )}
        </span>
      </div>
      <ClimateChart
        data-testid="room-climate-chart"
        now={now}
        series={climateSeries(values, humidity, band)}
      />
    </Surface>
  );
};

/**
 * The room's air conditioner: set temperature and mode.
 *
 * @param props - The `climate` entity, and the block title (the room's name on the control room).
 * @returns The block.
 */
export const ClimateBlock = ({
  entity,
  title = 'Climatisation',
}: {
  entity: HAState;
  title?: string;
}) => {
  const { performAction } = useHAState();
  const attributes = entity.attributes;
  const unavailable = entity.state === 'unavailable' || entity.state === 'unknown';
  // No made-up default: without a known setpoint a tap would send an arbitrary temperature.
  const target = Number(attributes.temperature ?? attributes.target_temperature);
  const modes: string[] = Array.isArray(attributes.hvac_modes) ? attributes.hvac_modes : [];
  const current = Number(attributes.current_temperature);

  return (
    <Surface
      title={title}
      data-testid="room-climate"
      action={
        <span className="text-[13px] text-muted">
          {unavailable
            ? 'Indisponible'
            : Number.isFinite(current)
              ? `${formatDegrees(current)} dans la pièce`
              : hvacModeLabel(entity.state)}
        </span>
      }
    >
      {!unavailable && (
        <>
          {Number.isFinite(target) && (
            <div className="flex justify-center">
              <Stepper
                value={target}
                step={Number(attributes.target_temp_step ?? 0.5)}
                min={Number(attributes.min_temp ?? 16)}
                max={Number(attributes.max_temp ?? 30)}
                format={formatDegrees}
                label="Consigne"
                onChange={(temperature) =>
                  void performAction(
                    entity,
                    'climate',
                    'set_temperature',
                    { temperature },
                    entity.state,
                  )
                }
              />
            </div>
          )}
          {modes.length > 0 && (
            <Segmented
              label="Mode"
              value={entity.state}
              options={modes.map((mode) => ({ value: mode, label: hvacModeLabel(mode) }))}
              onChange={(mode) =>
                void performAction(entity, 'climate', 'set_hvac_mode', { hvac_mode: mode }, mode)
              }
            />
          )}
        </>
      )}
    </Surface>
  );
};

/**
 * Room screen, for the room whose slug is in the route; an unknown room goes back home.
 *
 * @param props - Slug of the room and the widgets the user may see.
 * @returns The screen.
 */
export const RoomScreen = ({
  slug,
  visibleWidgets,
}: {
  slug: string;
  visibleWidgets: ReadonlySet<string>;
}) => {
  const { rooms, setRoomLevel, activateScene, toggleLight } = useRoomLights();
  const { indoor, outdoor } = useHouseTemperatures();
  const { data } = useHAData();
  const room = rooms.find((candidate) => candidate.slug === slug);
  const sensor = [...indoor, ...(outdoor ? [outdoor] : [])].find(
    (row) => roomSlug(row.area) === slug,
  );
  const name = room?.name ?? sensor?.area ?? null;
  const climate =
    name && visibleWidgets.has('climate')
      ? climateOfRoom(data?.all ?? [], data?.metadata ?? {}, name)
      : null;
  const floor = name
    ? Object.entries(data?.metadata ?? {}).find(([, meta]) => meta.area === name)?.[1].floor
    : undefined;

  // Rooms are named by the metadata, which may arrive after the states.
  const metadataLoaded = Object.keys(data?.metadata ?? {}).length > 0;
  useEffect(() => {
    // A link to a room that is gone (renamed, hidden): back home rather than an empty screen.
    if (metadataLoaded && !name) window.location.replace(routeHref({ screen: 'maison' }));
  }, [metadataLoaded, name]);
  if (!name) return null;

  const level = room?.on ? room.level : 0;
  const showLights = room && visibleWidgets.has('lights');

  return (
    <div data-testid="room-screen" className="flex flex-col gap-4">
      <BackLink href={routeHref({ screen: 'maison' })} label="Maison" />
      <div className="-mt-2 flex items-end justify-between gap-3 px-1">
        <h1 className="text-[34px] leading-[38px] font-extrabold tracking-[-0.02em]">{name}</h1>
        {floor && <span className="pb-1.5 text-sm text-muted">{floor}</span>}
      </div>
      {showLights && (
        <div className="grid grid-cols-[120px_minmax(0,1fr)] gap-2.5">
          <div
            role="img"
            aria-label={`Intensité ${level} %`}
            className="relative h-[236px] overflow-hidden rounded-block bg-surface"
          >
            <span
              aria-hidden="true"
              className="absolute inset-x-0 bottom-0 bg-gauge"
              style={{ height: `${level}%` }}
            />
            <span className="absolute top-3 left-3.5 text-[13px] text-muted">Intensité</span>
            <span className="absolute bottom-3 left-3.5 text-[32px] font-extrabold tracking-[-0.02em]">
              {level} %
            </span>
          </div>
          <div className="flex flex-col gap-1.5">
            {room.lights.map((light) => {
              const on = light.state === 'on';
              const brightness = Number(light.attributes.brightness);
              return (
                <button
                  key={light.entity_id}
                  type="button"
                  aria-pressed={on}
                  onClick={() => toggleLight(light.entity_id)}
                  className={cn(
                    'flex h-14 items-center justify-between rounded-row px-3.5 text-ink',
                    on ? 'bg-gauge' : 'bg-surface',
                  )}
                >
                  <span className="truncate text-[15px] font-semibold">
                    {light.attributes.friendly_name ?? light.entity_id}
                  </span>
                  <span className="text-[13px] text-muted">
                    {light.state === 'unavailable'
                      ? 'Indisponible'
                      : on
                        ? Number.isFinite(brightness) && brightness > 0
                          ? `${Math.round((brightness / 255) * 100)} %`
                          : 'Allumée'
                        : 'Éteinte'}
                  </span>
                </button>
              );
            })}
            {room.dimmable && (
              <div className="mt-auto flex gap-1.5">
                <button
                  type="button"
                  aria-label="Baisser l'intensité"
                  disabled={level === 0}
                  onClick={() => setRoomLevel(room, Math.max(0, level - LEVEL_STEP))}
                  className="h-[50px] flex-1 rounded-row bg-surface text-[22px] font-bold disabled:opacity-40"
                >
                  −
                </button>
                <button
                  type="button"
                  aria-label="Monter l'intensité"
                  disabled={level === 100}
                  onClick={() => setRoomLevel(room, Math.min(100, level + LEVEL_STEP))}
                  className="h-[50px] flex-1 rounded-row bg-surface text-[22px] font-bold disabled:opacity-40"
                >
                  +
                </button>
              </div>
            )}
          </div>
        </div>
      )}
      {showLights && room.scenes.length > 0 && (
        <Section title="Scènes" data-testid="room-scenes">
          <ScenePicker scenes={room.scenes} onPick={(scene) => activateScene(room, scene)} />
        </Section>
      )}
      {sensor && visibleWidgets.has('temperature') && <TemperatureBlock row={sensor} />}
      {climate && <ClimateBlock entity={climate} />}
    </div>
  );
};
