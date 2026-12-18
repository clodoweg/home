/**
 * ControlRoom — The house on one page on a computer (≥ 1280 px): lights, temperatures, energy and
 * its 12 months, cameras, devices, the cat, the alarm and the living room's air conditioner, and
 * the latest alerts. Every block is the one of a phone screen, side by side.
 */
import { format, parseISO } from 'date-fns';
import { fr } from 'date-fns/locale';

import { BarStrip } from '../../components/kit/BarStrip';
import { Surface } from '../../components/kit/Surface';
import { Switch } from '../../components/kit/Switch';
import { useUserProfile } from '../../context/UserContext';
import { useCatFeed } from '../../hooks/petkit/useCatFeed';
import { useAlertNotifications } from '../../hooks/useAlertNotifications';
import { BlockBoundary } from '../../components/kit/BlockBoundary';
import { useAlarmControl } from '../../hooks/useAlarmControl';
import { useDevices } from '../../hooks/useDevices';
import { useElectricityStats } from '../../hooks/useElectricityStats';
import { useEnedisData } from '../../hooks/useEnedisData';
import { useHAData } from '../../hooks/useHAData';
import { useHouseTemperatures } from '../../hooks/useHouseTemperatures';
import { useNow } from '../../hooks/useNow';
import { useRoomLights } from '../../hooks/useRoomLights';
import { alertHref } from '../../lib/alert-notifications';
import { homeHeadline } from '../../lib/home-status';
import { climateOfRoom } from '../../lib/room-climate';
import { cn } from '../../lib/utils';
import { HomeHeader } from '../HomeHeader';
import { routeHref } from '../routes';
import { formatAlertTime } from './AlertsScreen';
import { FountainBlock, TodayStrip } from './CatScreen';
import {
  changeText,
  formatNumber,
  useElectricitySupply,
  useGasSupply,
  useWaterSupply,
  type SupplyFigures,
} from './EnergyScreen';
import { FeedCardView, LightsSection, TemperaturesSection } from './HomeScreen';
import { ClimateBlock } from './RoomScreen';
import { AlarmBlock, CamerasSection } from './SecurityScreen';

/** One supply on one line: last day read and its change against the day before. */
const SupplyRow = ({
  label,
  figures,
  unit,
  decimals,
}: {
  label: string;
  figures: SupplyFigures;
  unit: string;
  decimals: number;
}) => {
  const last = figures.summary?.lastDay;
  return (
    <div className="flex items-baseline justify-between gap-3 border-t border-line py-2.5 first:border-t-0">
      <span className="font-semibold">{label}</span>
      <span className="text-right">
        <span className="block font-bold">
          {last ? `${formatNumber(last.value, decimals)} ${unit}` : '—'}
        </span>
        {last && (
          <span className="block text-xs text-muted">
            {format(parseISO(last.date.slice(0, 10)), 'd MMM', { locale: fr })}
            {changeText(last.change, 'la veille') && `, ${changeText(last.change, 'la veille')}`}
          </span>
        )}
      </span>
    </div>
  );
};

const ElectricityRow = () => (
  <SupplyRow label="Électricité" figures={useElectricitySupply()} unit="kWh" decimals={1} />
);
const GasRow = () => <SupplyRow label="Gaz" figures={useGasSupply()} unit="kWh" decimals={1} />;
const WaterRow = () => <SupplyRow label="Eau" figures={useWaterSupply()} unit="L" decimals={0} />;

/** Last day of each meter the user sees, and the way to the history. */
const EnergyBlock = ({ visibleWidgets }: { visibleWidgets: ReadonlySet<string> }) => (
  <Surface
    title="Énergie"
    data-testid="control-energy"
    action={
      <a href={routeHref({ screen: 'historique' })} className="text-sm font-semibold text-accent">
        Historique
      </a>
    }
  >
    <div>
      {visibleWidgets.has('electricity') && <ElectricityRow />}
      {visibleWidgets.has('gas') && <GasRow />}
      {visibleWidgets.has('water') && <WaterRow />}
    </div>
  </Surface>
);

/** Electricity of the last 12 months, against the same months a year earlier. */
const YearBlock = () => {
  const { data } = useEnedisData();
  const { yearStats } = useElectricityStats(data || null);
  if (!yearStats || yearStats.months.length === 0) return null;
  const months = yearStats.months.map((month) => month.value / 1000);
  // Only months known both years count, as in the history.
  const pairs = months
    .map((value, index) => [value, yearStats.comparisonMonths[index] ?? 0] as const)
    .filter(([value, previous]) => value > 0 && previous > 0);
  const now = pairs.reduce((sum, [value]) => sum + value, 0);
  const before = pairs.reduce((sum, [, previous]) => sum + previous, 0);
  const change = before > 0 ? ((now - before) / before) * 100 : null;
  return (
    <Surface title="12 mois" data-testid="control-year">
      <p className="text-sm text-muted">
        Électricité
        {change !== null && `, ${changeText(change, 'un an plus tôt')}`}
      </p>
      <BarStrip
        values={months}
        highlightLast
        label="Électricité par mois sur 12 mois"
        className="h-20"
      />
      <div className="flex justify-between text-xs text-muted" aria-hidden="true">
        {yearStats.months.map((month) => (
          <span key={month.date}>{format(parseISO(month.date), 'MMMMM', { locale: fr })}</span>
        ))}
      </div>
    </Surface>
  );
};

const WASHER_PHASE = {
  finished: 'Terminé',
  running: 'En marche',
  paused: 'En pause',
  off: 'Arrêté',
};

/** One line per device the user shows: spa, washer, printer (« Indisponible » when not reported). */
function deviceRows(
  { spa, washer, printer }: Pick<ReturnType<typeof useDevices>, 'spa' | 'washer' | 'printer'>,
  has: (id: string) => boolean,
): { name: string; state: string }[] {
  const spaState = spa
    ? `${formatNumber(spa.current, 1)}°${spa.target === null ? '' : `, consigne ${formatNumber(spa.target, 1)}°`}`
    : 'Indisponible';
  const printerState = printer
    ? printer.active
      ? `${Math.round(printer.progress)} %`
      : printer.statusLabel
    : 'Indisponible';
  return [
    has('spa') && { name: 'Spa', state: spaState },
    has('washing_machine') && {
      name: 'Lave-linge',
      state: washer ? WASHER_PHASE[washer.phase] : 'Indisponible',
    },
    has('bambu_lab') && { name: 'Imprimante 3D', state: printerState },
  ].filter((row): row is { name: string; state: string } => !!row);
}

/** Spa, washer and printer in one line each, then the plugs with their switch. */
const DevicesBlock = ({ visibleWidgets }: { visibleWidgets: ReadonlySet<string> }) => {
  const devices = useDevices();
  const { plugs, togglePlug } = devices;
  const rows = deviceRows(devices, (id) => visibleWidgets.has(id));
  const shownPlugs = visibleWidgets.has('plugs') ? (plugs ?? []) : [];
  return (
    <Surface
      title="Appareils"
      data-testid="control-devices"
      action={
        <a href={routeHref({ screen: 'appareils' })} className="text-sm font-semibold text-accent">
          Détails
        </a>
      }
    >
      <div>
        {rows.map((row) => (
          <div
            key={row.name}
            className="flex justify-between gap-3 border-t border-line py-2.5 first:border-t-0"
          >
            <span className="font-semibold">{row.name}</span>
            <span className="text-muted">{row.state}</span>
          </div>
        ))}
        {shownPlugs.map((plug) => (
          <div
            key={plug.id}
            className="flex items-center justify-between gap-3 border-t border-line py-2 first:border-t-0"
          >
            <span>
              <span className="block font-semibold">{plug.name}</span>
              <span className="block text-xs text-muted">
                {plug.on
                  ? plug.watts !== null
                    ? `${Math.round(plug.watts)} W`
                    : 'Allumée'
                  : 'Éteinte'}
              </span>
            </span>
            <Switch checked={plug.on} onChange={() => togglePlug(plug)} label={plug.name} />
          </div>
        ))}
      </div>
    </Surface>
  );
};

/** The ration, today's meals and the fountain. */
const CatBlock = ({ visibleWidgets }: { visibleWidgets: ReadonlySet<string> }) => {
  const now = useNow();
  // One feed state for the card and the strip, so a ration given here shows on both at once.
  const feed = useCatFeed();
  const { petkit, feeder, fountain, todayMeals, hasRecords } = feed;
  return (
    <div data-testid="control-cat" className="flex flex-col gap-4">
      {visibleWidgets.has('feeder') && <FeedCardView feed={feed} />}
      {visibleWidgets.has('feeder') && feeder && hasRecords && (
        <TodayStrip meals={todayMeals} now={now} />
      )}
      {visibleWidgets.has('fountain') && fountain && (
        <FountainBlock petkit={petkit} fountain={fountain} now={now} />
      )}
    </div>
  );
};

/** The living room's air conditioner, when the living room has one. */
const LivingClimate = () => {
  const { data } = useHAData();
  const { living } = useHouseTemperatures();
  const entity = living && data ? climateOfRoom(data.all, data.metadata, living.area) : null;
  return entity ? <ClimateBlock entity={entity} /> : null;
};

/** The five latest alerts, each opening its screen. */
const AlertsBlock = () => {
  const { notifications } = useAlertNotifications();
  return (
    <Surface
      title="Alertes"
      data-testid="control-alerts"
      action={
        <a href={routeHref({ screen: 'alertes' })} className="text-sm font-semibold text-accent">
          Toutes
        </a>
      }
    >
      {notifications.length === 0 ? (
        <p className="text-sm text-muted">Aucune alerte ces 30 derniers jours.</p>
      ) : (
        <ul>
          {notifications.slice(0, 5).map((item) => (
            <li key={item.id} className="border-t border-line first:border-t-0">
              <a
                href={alertHref(item.category)}
                className={cn(
                  'flex justify-between gap-3 py-2.5 text-ink no-underline',
                  !item.read && 'font-bold',
                )}
              >
                <span className="min-w-0 truncate">{item.body || item.title}</span>
                <time dateTime={item.createdAt} className="shrink-0 text-xs font-normal text-muted">
                  {formatAlertTime(item.createdAt)}
                </time>
              </a>
            </li>
          ))}
        </ul>
      )}
    </Surface>
  );
};

/**
 * The control room.
 *
 * @param props - Widgets the user may see.
 * @returns The page.
 */
export const ControlRoom = ({ visibleWidgets }: { visibleWidgets: ReadonlySet<string> }) => {
  const { isAdmin } = useUserProfile();
  const { rooms } = useRoomLights();
  const { mode, status } = useAlarmControl();
  const { living } = useHouseTemperatures();
  const has = (id: string) => visibleWidgets.has(id);
  const headline = homeHeadline({
    armed: has('alarm') && mode !== 'off' && status === 'normal',
    triggered: has('alarm') && status === 'triggered',
    roomsOn: has('lights') ? rooms.filter((room) => room.on).length : 0,
    living: has('temperature') && living ? { name: living.area, temperature: living.temp } : null,
  });
  const energy = ['electricity', 'gas', 'water'].some(has);
  const devices = ['spa', 'washing_machine', 'bambu_lab', 'plugs'].some(has);

  return (
    <div data-testid="control-room" className="flex flex-col gap-5">
      <HomeHeader />
      <h1 className="-mt-2 px-1 text-[34px] leading-[38px] font-extrabold tracking-[-0.02em]">
        {headline}
      </h1>
      {/* Two stacked columns, so a missing block never leaves a hole. */}
      <div className="grid grid-cols-3 items-start gap-4">
        <div className="col-span-2 flex flex-col gap-4">
          {has('lights') && (
            <BlockBoundary name="Lumières">
              <LightsSection />
            </BlockBoundary>
          )}
          {has('temperature') && (
            <BlockBoundary name="Températures">
              <TemperaturesSection showWeather={has('weather')} />
            </BlockBoundary>
          )}
          {has('arlo') && (
            <BlockBoundary name="Caméras">
              <CamerasSection />
            </BlockBoundary>
          )}
          {(devices || has('electricity')) && (
            <div className="grid grid-cols-2 items-start gap-4">
              {devices && (
                <BlockBoundary name="Appareils">
                  <DevicesBlock visibleWidgets={visibleWidgets} />
                </BlockBoundary>
              )}
              {has('electricity') && (
                <BlockBoundary name="12 mois">
                  <YearBlock />
                </BlockBoundary>
              )}
            </div>
          )}
        </div>
        <div className="flex flex-col gap-4">
          {(has('alarm') || has('climate')) && (
            <div data-testid="control-alarm" className="flex flex-col gap-4">
              {has('alarm') && (
                <BlockBoundary name="Alarme">
                  <AlarmBlock />
                </BlockBoundary>
              )}
              {has('climate') && (
                <BlockBoundary name="Climatisation">
                  <LivingClimate />
                </BlockBoundary>
              )}
            </div>
          )}
          {energy && (
            <BlockBoundary name="Énergie">
              <EnergyBlock visibleWidgets={visibleWidgets} />
            </BlockBoundary>
          )}
          {(has('feeder') || has('fountain')) && (
            <BlockBoundary name="Le chat">
              <CatBlock visibleWidgets={visibleWidgets} />
            </BlockBoundary>
          )}
          {isAdmin && (
            <BlockBoundary name="Alertes">
              <AlertsBlock />
            </BlockBoundary>
          )}
        </div>
      </div>
    </div>
  );
};
