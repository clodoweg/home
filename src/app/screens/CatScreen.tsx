/**
 * CatScreen — The cat: the one-tap ration, today's meals on a 24 h strip, the portions of the
 * last 7 days and the fountain (water, visits, filter).
 */
import { format, subDays } from 'date-fns';
import { fr } from 'date-fns/locale';

import { BackLink } from '../../components/kit/BackLink';
import { BarStrip } from '../../components/kit/BarStrip';
import { ScreenTitle } from '../../components/kit/ScreenTitle';
import { Surface } from '../../components/kit/Surface';
import { Skeleton } from '../../components/ui/Skeleton';
import { useNow } from '../../hooks/useNow';
import { useCatFeed } from '../../hooks/petkit/useCatFeed';
import { useFountainDay } from '../../hooks/petkit/useFountainDay';
import { cn } from '../../lib/utils';
import type { PetKitData, PetkitDevice } from '../../services/api';
import { routeHref } from '../routes';

const DAY_MS = 24 * 60 * 60 * 1000;
const HOUR_MARKS = ['0 h', '6 h', '12 h', '18 h', '24 h'];

/** Position on the 24 h strip, in percent of the day. */
const dayPercent = (time: number, dayStart: number) => ((time - dayStart) / DAY_MS) * 100;

/** Today's meals as dots on a 0 h – 24 h line, with the current time. */
export const TodayStrip = ({ meals, now }: { meals: number[]; now: number }) => {
  const dayStart = new Date(now).setHours(0, 0, 0, 0);
  return (
    <Surface title="Aujourd’hui" data-testid="cat-today">
      <div
        role="img"
        aria-label={
          meals.length === 0
            ? 'Pas encore de repas aujourd’hui'
            : `Repas à ${meals.map((meal) => format(meal, 'HH:mm')).join(', ')}`
        }
        className="relative h-8"
      >
        <span className="absolute inset-x-0 top-1/2 h-0.5 -translate-y-1/2 rounded-full bg-data" />
        <span
          className="absolute top-0 h-8 w-0.5 bg-accent"
          style={{ left: `${dayPercent(now, dayStart)}%` }}
        />
        {meals.map((meal) => (
          <span
            key={meal}
            data-meal={format(meal, 'HH:mm')}
            className="absolute top-1/2 size-3 -translate-1/2 rounded-full border-2 border-surface bg-ink"
            style={{ left: `${dayPercent(meal, dayStart)}%` }}
          />
        ))}
      </div>
      <div className="flex justify-between text-xs text-muted" aria-hidden="true">
        {HOUR_MARKS.map((mark) => (
          <span key={mark}>{mark}</span>
        ))}
      </div>
    </Surface>
  );
};

/** Portions served on each of the last 7 days, figure above each bar, day below. */
const WeekBars = ({ lastWeek, now }: { lastWeek: number[]; now: number }) => (
  <Surface title="Rations servies" data-testid="cat-week">
    <div className="grid grid-cols-7 gap-0.5 text-center text-xs font-semibold">
      {lastWeek.map((rations, index) => (
        // eslint-disable-next-line @eslint-react/no-array-index-key -- slots are days, never reordered.
        <span key={index}>{rations}</span>
      ))}
    </div>
    <BarStrip
      values={lastWeek}
      highlightLast
      label={`Rations des 7 derniers jours : ${lastWeek.join(', ')}`}
      className="h-20"
    />
    <div className="grid grid-cols-7 gap-0.5 text-center text-xs text-muted" aria-hidden="true">
      {lastWeek.map((_, index) => (
        // eslint-disable-next-line @eslint-react/no-array-index-key -- slots are days, never reordered.
        <span key={index}>
          {format(subDays(now, lastWeek.length - 1 - index), 'EEEEE', { locale: fr })}
        </span>
      ))}
    </div>
  </Surface>
);

/** The fountain's water level, today's visits and filter life. */
export const FountainBlock = ({
  petkit,
  fountain,
  now,
}: {
  petkit: PetKitData | null;
  fountain: PetkitDevice;
  now: number;
}) => {
  const { waterLevelStatus, activity, filterLife } = useFountainDay(
    petkit,
    fountain,
    new Date(now),
  );
  const waterLow = waterLevelStatus !== 0;
  const filter = Math.max(0, Math.min(100, Math.round(filterLife)));
  return (
    <Surface title="Fontaine" data-testid="cat-fountain">
      <dl className="grid grid-cols-3 gap-3">
        <div>
          <dt className="text-xs text-muted">Eau</dt>
          <dd
            data-testid="cat-fountain-water"
            className={cn('text-[19px] font-bold', waterLow && 'text-danger')}
          >
            {waterLow ? 'À remplir' : 'Normale'}
          </dd>
        </div>
        <div>
          <dt className="text-xs text-muted">Passages</dt>
          <dd data-testid="cat-fountain-visits" className="text-[19px] font-bold">
            {activity.total}
          </dd>
        </div>
        <div>
          <dt className="text-xs text-muted">Filtre</dt>
          <dd data-testid="cat-fountain-filter" className="text-[19px] font-bold">
            {filter} %
          </dd>
        </div>
      </dl>
      <div className="h-1.5 rounded-full bg-data">
        <div
          className={cn('h-full rounded-full', filter < 15 ? 'bg-danger' : 'bg-accent')}
          style={{ width: `${filter}%` }}
        />
      </div>
      <p className="text-sm text-muted">
        {waterLow
          ? 'Le réservoir est presque vide.'
          : activity.total > 0
            ? `${activity.total} passage${activity.total > 1 ? 's' : ''} aujourd’hui.`
            : 'Pas encore de passage aujourd’hui.'}{' '}
        {filter < 15 && 'Pense à changer le filtre.'}
      </p>
    </Surface>
  );
};

/**
 * The cat's screen.
 *
 * @param props - Whether the feeder and fountain widgets are visible to the user.
 * @returns The screen, a skeleton while Petkit answers.
 */
export const CatScreen = ({
  showFeeder,
  showFountain,
}: {
  showFeeder: boolean;
  showFountain: boolean;
}) => {
  const now = useNow();
  const {
    petkit,
    loading,
    feeder: anyFeeder,
    fountain: anyFountain,
    justFed,
    isFeeding,
    handleFeed,
    lastMeal,
    todayMeals,
    lastWeek,
    hasRecords,
  } = useCatFeed();
  const feeder = showFeeder ? anyFeeder : undefined;
  const fountain = showFountain ? anyFountain : undefined;

  return (
    <div data-testid="cat-screen" className="flex flex-col gap-4 px-4 pb-6 xl:px-0">
      <BackLink href={routeHref({ screen: 'maison' })} label="Maison" />
      <ScreenTitle>Le chat</ScreenTitle>
      {loading ? (
        <Skeleton
          data-testid="cat-loading"
          aria-label="Le chat, en cours de chargement"
          className="h-[360px] rounded-block"
        />
      ) : (
        <>
          {feeder && (
            <Surface data-testid="cat-feeder">
              <p className="text-[15px]">
                {lastMeal
                  ? `Dernier repas à ${format(lastMeal, 'HH:mm')}.`
                  : 'Pas encore de repas aujourd’hui.'}
              </p>
              <button
                type="button"
                data-testid="cat-feed"
                disabled={isFeeding}
                onClick={() => void handleFeed()}
                className={cn(
                  'min-h-16 rounded-[16px] px-4 text-[19px] font-bold text-ink',
                  justFed ? 'bg-success' : 'bg-gauge',
                )}
              >
                {justFed ? 'Ration donnée' : 'Donner une ration'}
              </button>
            </Surface>
          )}
          {feeder && hasRecords && <TodayStrip meals={todayMeals} now={now} />}
          {feeder && hasRecords && <WeekBars lastWeek={lastWeek} now={now} />}
          {fountain && <FountainBlock petkit={petkit} fountain={fountain} now={now} />}
          {!feeder && !fountain && (
            <p className="text-muted">Petkit ne remonte ni distributeur ni fontaine.</p>
          )}
        </>
      )}
    </div>
  );
};
