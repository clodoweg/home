/**
 * HomeScreen — The house at a glance: one sentence, the alarm and the cat's ration, a gauge per
 * room of lights, and the temperatures (outdoors last, with tomorrow's forecast).
 */
import { Fragment, useState } from 'react';

import { format } from 'date-fns';
import { ShieldCheck } from 'lucide-react';

import { BlockBoundary } from '../../components/kit/BlockBoundary';
import { RoomGauge } from '../../components/kit/RoomGauge';
import { ScenePicker } from '../../components/kit/ScenePicker';
import { Section } from '../../components/kit/Surface';
import { Skeleton } from '../../components/ui/Skeleton';
import { useAlarmControl } from '../../hooks/useAlarmControl';
import { useHAData } from '../../hooks/useHAData';
import { useHouseTemperatures } from '../../hooks/useHouseTemperatures';
import { useRoomLights } from '../../hooks/useRoomLights';
import { useWeatherForecast } from '../../hooks/useWeatherForecast';
import { useCatFeed } from '../../hooks/petkit/useCatFeed';
import type { AlarmStatus } from '../../lib/alarm-modes';
import { homeHeadline } from '../../lib/home-status';
import { translateCondition } from '../../lib/labels';
import { roomSlug } from '../../lib/rooms';
import type { HAState } from '../../services/api';
import { cn } from '../../lib/utils';
import { HomeHeader } from '../HomeHeader';
import { routeHref } from '../routes';

const formatDegrees = (value: number, decimals = 1) =>
  `${value.toLocaleString('fr-FR', { maximumFractionDigits: decimals })}°`;

/** Words of the home alarm card for each case. */
function alarmCardText(
  armed: boolean,
  status: AlarmStatus,
  canControl: boolean,
): { title: string; hint: string } {
  if (status === 'unavailable') {
    return { title: 'Alarme indisponible', hint: 'Home Assistant ne la joint plus' };
  }
  const title =
    status === 'triggered' ? 'Alarme déclenchée' : armed ? 'Alarme mise' : 'Alarme coupée';
  if (!canControl) return { title, hint: 'Réglée par un compte autorisé' };
  return { title, hint: armed ? 'Appuyer pour couper' : 'Appuyer pour mettre' };
}

/**
 * Big alarm button: one tap turns it on (away) or off. Read-only (no button) when the user has no
 * alarm right or the panel is out of reach; red while it is going off.
 */
const AlarmButton = () => {
  const { alarm, mode, status, canControl, setMode } = useAlarmControl();
  if (!alarm) return null;
  const armed = mode !== 'off';
  const { title, hint } = alarmCardText(armed, status, canControl);
  const className = cn(
    'flex min-h-[132px] flex-col justify-between rounded-block p-4 text-left',
    status === 'triggered'
      ? 'bg-danger text-surface'
      : armed && status === 'normal'
        ? 'bg-ink text-surface'
        : 'bg-surface text-ink',
  );
  const content = (
    <>
      <ShieldCheck size={26} aria-hidden="true" />
      <span className="flex flex-col gap-0.5">
        <span className="text-xl font-bold">{title}</span>
        <span className="text-[13px] opacity-80">{hint}</span>
      </span>
    </>
  );
  if (!canControl) {
    return (
      <div data-testid="home-alarm" data-status={status} className={className}>
        {content}
      </div>
    );
  }
  return (
    <button
      type="button"
      data-testid="home-alarm"
      data-status={status}
      aria-pressed={armed}
      onClick={() => setMode(armed ? 'off' : 'away')}
      className={className}
    >
      {content}
    </button>
  );
};

/**
 * The cat's card: link to its screen, and the one-tap ration.
 *
 * @param props - The cat's feed state, shared with a neighbour block so a ration shows on both.
 * @returns The card.
 */
export const FeedCardView = ({ feed }: { feed: ReturnType<typeof useCatFeed> }) => {
  const { loading, feeder, justFed, isFeeding, handleFeed, lastMeal } = feed;
  if (loading) {
    return (
      <Skeleton
        data-testid="home-feed-loading"
        aria-label="Le chat, en cours de chargement"
        className="min-h-[132px] rounded-block"
      />
    );
  }
  if (!feeder) return null;
  return (
    <div className="flex min-h-[132px] flex-col justify-between gap-3 rounded-block bg-surface p-4">
      <a
        href={routeHref({ screen: 'chat' })}
        className="flex justify-between text-[13px] text-muted no-underline"
      >
        <span>Le chat</span>
        <span aria-hidden="true">›</span>
      </a>
      <button
        type="button"
        data-testid="home-feed"
        disabled={isFeeding}
        onClick={() => void handleFeed()}
        className={cn(
          'flex flex-col gap-0.5 rounded-[14px] p-3 text-left text-ink',
          justFed ? 'bg-success' : 'bg-gauge',
        )}
      >
        <span className="text-[17px] font-bold">
          {justFed ? 'Ration donnée' : 'Donner une ration'}
        </span>
        <span className="text-xs text-muted">
          {justFed
            ? 'À l’instant'
            : lastMeal
              ? `Dernier repas à ${format(lastMeal, 'HH:mm')}`
              : 'Pas encore de repas aujourd’hui'}
        </span>
      </button>
    </div>
  );
};

const FeedCard = () => <FeedCardView feed={useCatFeed()} />;

/** Rooms of lights as gauges, with « Tout éteindre » for the rooms shown. */
export const LightsSection = ({ className }: { className?: string }) => {
  const { rooms, toggleRoom, setRoomLevel, activateScene, allOff } = useRoomLights();
  const [scenesOf, setScenesOf] = useState<string | null>(null);
  if (rooms.length === 0) return null;
  return (
    <Section
      title="Lumières"
      data-testid="home-lights"
      className={className}
      action={
        <button
          type="button"
          data-testid="home-all-off"
          disabled={!rooms.some((room) => room.on)}
          onClick={allOff}
          className="py-2.5 text-sm font-semibold text-accent disabled:text-muted"
        >
          Tout éteindre
        </button>
      }
    >
      <div className="flex flex-col gap-1.5">
        {rooms.map((room) => (
          <Fragment key={room.name}>
            <RoomGauge
              name={room.name}
              level={room.level}
              on={room.on}
              dimmable={room.dimmable}
              onToggle={() => toggleRoom(room)}
              onLevel={(level) => setRoomLevel(room, level)}
              detailHref={routeHref({ screen: 'piece', param: room.slug })}
              onLongPress={room.scenes.length > 0 ? () => setScenesOf(room.name) : undefined}
            />
            {scenesOf === room.name && (
              <ScenePicker
                data-testid="home-scenes"
                scenes={room.scenes}
                onPick={(scene) => {
                  activateScene(room, scene);
                  setScenesOf(null);
                }}
                onClose={() => setScenesOf(null)}
              />
            )}
          </Fragment>
        ))}
      </div>
    </Section>
  );
};

/** Tomorrow's forecast in a few words (« Demain 9°, nuageux »). */
const useTomorrow = (weather: HAState | undefined) => {
  const { data } = useWeatherForecast(
    weather ?? ({ entity_id: 'weather.none', attributes: {} } as HAState),
    'daily',
    !!weather,
  );
  const tomorrow = data?.[1];
  if (!tomorrow || tomorrow.temperature === undefined) return null;
  const condition = tomorrow.condition
    ? `, ${translateCondition(tomorrow.condition).toLowerCase()}`
    : '';
  return `Demain ${formatDegrees(tomorrow.temperature, 0)}${condition}`;
};

const TempCard = ({
  href,
  room,
  value,
  note,
}: {
  href?: string;
  room: string;
  value: string;
  note?: string | null;
}) => {
  const content = (
    <>
      <span className="text-[13px] text-muted">{room}</span>
      <span className="text-[26px] font-bold tracking-[-0.02em]">{value}</span>
      {note && <span className="text-xs text-muted">{note}</span>}
    </>
  );
  const className =
    'flex flex-col gap-0.5 rounded-row bg-surface px-3.5 py-3 text-ink no-underline';
  return href ? (
    <a href={href} className={className}>
      {content}
    </a>
  ) : (
    <div className={className}>{content}</div>
  );
};

/** Indoor temperatures, then outdoors (the house's sensor, else the weather service). */
export const TemperaturesSection = ({
  showWeather,
  className,
}: {
  showWeather: boolean;
  className?: string;
}) => {
  const { indoor, outdoor } = useHouseTemperatures();
  const { data } = useHAData();
  const weather = showWeather ? data?.weather[0] : undefined;
  const tomorrow = useTomorrow(weather);
  const weatherTemp = Number(weather?.attributes.temperature);
  const outdoorTemp = outdoor?.temp ?? (Number.isFinite(weatherTemp) ? weatherTemp : null);
  if (indoor.length === 0 && outdoorTemp === null) return null;
  return (
    <Section title="Températures" data-testid="home-temperatures" className={className}>
      <div className="grid grid-cols-2 gap-1.5 xl:grid-cols-4">
        {indoor.map((row) => (
          <TempCard
            key={row.tempId}
            href={routeHref({ screen: 'piece', param: roomSlug(row.area) })}
            room={row.name}
            value={formatDegrees(row.temp)}
            note={row.humidity !== null ? `Humidité ${Math.round(row.humidity)} %` : null}
          />
        ))}
        {outdoorTemp !== null && (
          <TempCard room="Dehors" value={formatDegrees(outdoorTemp)} note={tomorrow} />
        )}
      </div>
    </Section>
  );
};

/**
 * Home screen.
 *
 * @param props - Widgets the user may see.
 * @returns The screen.
 */
export const HomeScreen = ({ visibleWidgets }: { visibleWidgets: ReadonlySet<string> }) => {
  const { rooms } = useRoomLights();
  const { mode, status } = useAlarmControl();
  const { living } = useHouseTemperatures();
  const showAlarm = visibleWidgets.has('alarm');
  const showFeed = visibleWidgets.has('feeder');
  const headline = homeHeadline({
    armed: showAlarm && mode !== 'off' && status === 'normal',
    triggered: showAlarm && status === 'triggered',
    roomsOn: visibleWidgets.has('lights') ? rooms.filter((room) => room.on).length : 0,
    living:
      visibleWidgets.has('temperature') && living
        ? { name: living.area, temperature: living.temp }
        : null,
  });

  return (
    <div data-testid="home-screen" className="flex flex-col gap-5">
      <HomeHeader />
      <h1 className="-mt-2 px-1 text-[34px] leading-[38px] font-extrabold tracking-[-0.02em]">
        {headline}
      </h1>
      {(showAlarm || showFeed) && (
        <div className="grid grid-cols-2 gap-2.5 [&>*:only-child]:col-span-2">
          {showAlarm && (
            <BlockBoundary name="Alarme">
              <AlarmButton />
            </BlockBoundary>
          )}
          {showFeed && (
            <BlockBoundary name="Le chat">
              <FeedCard />
            </BlockBoundary>
          )}
        </div>
      )}
      {visibleWidgets.has('lights') && (
        <BlockBoundary name="Lumières">
          <LightsSection />
        </BlockBoundary>
      )}
      {visibleWidgets.has('temperature') && (
        <BlockBoundary name="Températures">
          <TemperaturesSection showWeather={visibleWidgets.has('weather')} />
        </BlockBoundary>
      )}
    </div>
  );
};
