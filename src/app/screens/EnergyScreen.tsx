/**
 * EnergyScreen — Electricity, gas and water one at a time: the last day read against the day
 * before, 30 days of bars (days not read leave a gap), the last 7 days against the week before,
 * the cost of the month so far, and the way to the history.
 */
import { useMemo, useState } from 'react';
import { format, parseISO } from 'date-fns';
import { fr } from 'date-fns/locale';

import { BarStrip } from '../../components/kit/BarStrip';
import { ScreenTitle } from '../../components/kit/ScreenTitle';
import { Segmented } from '../../components/kit/Segmented';
import { Surface } from '../../components/kit/Surface';
import { Skeleton } from '../../components/ui/Skeleton';
import type { DailyPoint } from '../../hooks/energy-series';
import { useElectricityStats } from '../../hooks/useElectricityStats';
import { useEnedisData } from '../../hooks/useEnedisData';
import { useGasWidgetData } from '../../hooks/useGasStats';
import { useWaterWidgetData } from '../../hooks/useWaterStats';
import { supplyMonth, type SupplyMonth } from '../../lib/energy-supply';
import { summarizeEnergy, type EnergySummary } from '../../lib/energy-summary';
import { electricityPrice, gasPrice } from '../../lib/history/tariffs';
import { routeHref } from '../routes';

type Supply = 'electricity' | 'gas' | 'water';

const SUPPLIES: readonly { value: Supply; label: string }[] = [
  { value: 'electricity', label: 'Électricité' },
  { value: 'gas', label: 'Gaz' },
  { value: 'water', label: 'Eau' },
];

export const formatNumber = (value: number, decimals: number) =>
  value.toLocaleString('fr-FR', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });

const formatDay = (date: string, pattern: string) =>
  format(parseISO(date.slice(0, 10)), pattern, { locale: fr });

/**
 * A change in words: « 3 % de moins que la veille », « stable » within ±2 %.
 *
 * @param change - Change in %, or null when unknown.
 * @param against - What the value is compared with.
 * @returns The words, or null when unknown.
 */
export function changeText(change: number | null, against: string): string | null {
  if (change === null) return null;
  if (Math.abs(change) <= 2) return `stable par rapport à ${against}`;
  return `${formatNumber(Math.abs(change), 0)} % de ${change > 0 ? 'plus' : 'moins'} que ${against}`;
}

interface SupplyPanelProps extends SupplyFigures {
  unit: string;
  decimals: number;
}

/** The figures of one supply. */
const SupplyPanel = ({ isLoading, summary, month, unit, decimals }: SupplyPanelProps) => {
  if (isLoading && !summary) {
    return <Skeleton data-testid="energy-loading" className="h-[420px] rounded-block" />;
  }
  if (!summary || !month) {
    return (
      <Surface data-testid="energy-empty">
        <p className="text-muted">Pas encore de relevé.</p>
      </Surface>
    );
  }
  const last = summary.lastDay;
  const lastChange = last && changeText(last.change, 'la veille');
  const weekChange = changeText(summary.weekChange, 'la semaine d’avant');
  return (
    <>
      <Surface data-testid="energy-last-day">
        {last && (
          <div>
            <p className="text-[13px] text-muted first-letter:uppercase">
              {formatDay(last.date, 'EEEE d MMMM')}
            </p>
            <p
              data-testid="energy-last-value"
              className="text-[40px] font-extrabold tracking-[-0.03em]"
            >
              {formatNumber(last.value, decimals)} {unit}
            </p>
            {lastChange && (
              <p data-testid="energy-last-change" className="text-sm text-muted">
                {lastChange}
              </p>
            )}
          </div>
        )}
        <BarStrip
          values={month.last30}
          highlightLast
          label={`Consommation par jour sur 30 jours, du ${formatDay(month.from, 'd MMMM')} au ${formatDay(month.to, 'd MMMM')}`}
          className="h-24"
        />
        <div className="flex justify-between text-xs text-muted" aria-hidden="true">
          <span>{formatDay(month.from, 'd MMM')}</span>
          <span>{formatDay(month.to, 'd MMM')}</span>
        </div>
      </Surface>
      <div className="grid grid-cols-2 gap-4">
        <Surface data-testid="energy-week">
          <p className="text-[13px] text-muted">7 derniers jours</p>
          <p className="text-[22px] font-bold">
            {formatNumber(summary.total, decimals)} {unit}
          </p>
          {weekChange && (
            <p data-testid="energy-week-change" className="text-xs text-muted">
              {weekChange}
            </p>
          )}
        </Surface>
        <Surface data-testid="energy-month">
          <p className="text-[13px] text-muted first-letter:uppercase">
            {formatDay(month.to, 'MMMM')}, à ce jour
          </p>
          <p className="text-[22px] font-bold">{formatNumber(month.monthCost, 0)} €</p>
          <p className="text-xs text-muted">hors abonnement</p>
        </Surface>
      </div>
      {month.average !== null && (
        <Surface>
          <p className="text-[13px] text-muted">Moyenne par jour, sur 30 jours</p>
          <p className="text-[19px] font-bold">
            {formatNumber(month.average, decimals)} {unit}
          </p>
        </Surface>
      )}
    </>
  );
};

/** Figures of one supply for the energy screen and the control room. */
export interface SupplyFigures {
  isLoading: boolean;
  summary: EnergySummary | null;
  month: SupplyMonth | null;
}

/**
 * Electricity (Enedis): week, last day and 30 days, in kWh.
 *
 * @returns The figures.
 */
export function useElectricitySupply(): SupplyFigures {
  const { data, isLoading } = useEnedisData();
  const { weekStats, headerStats } = useElectricityStats(data || null);
  const summary = useMemo(
    () =>
      weekStats &&
      summarizeEnergy(
        // Enedis gives Wh; the week's comparison values are already in kWh.
        weekStats.days.map((day): DailyPoint => ({ date: day.date, value: day.value / 1000 })),
        weekStats.comparisonDays,
        headerStats,
      ),
    [weekStats, headerStats],
  );
  const month = useMemo(
    () =>
      supplyMonth(
        (data?.dailyConsumption ?? []).map((day) => ({
          date: day.date.slice(0, 10),
          value: day.value / 1000,
        })),
        electricityPrice,
      ),
    [data],
  );
  return { isLoading, summary, month };
}

/**
 * Gas (GRDF): week, last day and 30 days, in kWh, estimates left out.
 *
 * @returns The figures.
 */
export function useGasSupply(): SupplyFigures {
  const { isLoading, dailyData, weekStats, dayTrend } = useGasWidgetData();
  const summary = useMemo(
    () => weekStats && summarizeEnergy(weekStats.days, weekStats.comparisonDays, dayTrend),
    [weekStats, dayTrend],
  );
  const month = useMemo(() => supplyMonth(dailyData, (day) => gasPrice(day).price), [dailyData]);
  return { isLoading, summary, month };
}

/**
 * Water (Suez): week, last day and 30 days, in litres.
 *
 * @returns The figures.
 */
export function useWaterSupply(): SupplyFigures {
  const { isLoading, dailyData, price, weekStats, dayTrend } = useWaterWidgetData();
  const summary = useMemo(
    () => weekStats && summarizeEnergy(weekStats.days, weekStats.comparisonDays, dayTrend),
    [weekStats, dayTrend],
  );
  // Suez's price is per m³, the days are in litres.
  const month = useMemo(() => supplyMonth(dailyData, () => price / 1000), [dailyData, price]);
  return { isLoading, summary, month };
}

const ElectricityPanel = () => <SupplyPanel {...useElectricitySupply()} unit="kWh" decimals={1} />;
const GasPanel = () => <SupplyPanel {...useGasSupply()} unit="kWh" decimals={1} />;
const WaterPanel = () => <SupplyPanel {...useWaterSupply()} unit="L" decimals={0} />;

const PANELS: Record<Supply, () => React.ReactNode> = {
  electricity: ElectricityPanel,
  gas: GasPanel,
  water: WaterPanel,
};

/**
 * The energy screen: one supply at a time, only those whose widget the user sees.
 *
 * @param props - Widgets the user may see.
 * @returns The screen.
 */
export const EnergyScreen = ({ visibleWidgets }: { visibleWidgets: ReadonlySet<string> }) => {
  const supplies = SUPPLIES.filter((supply) => visibleWidgets.has(supply.value));
  const [chosen, setChosen] = useState<Supply | null>(null);
  const supply = supplies.find((s) => s.value === chosen)?.value ?? supplies[0]?.value;
  const Panel = supply ? PANELS[supply] : null;
  return (
    <div data-testid="energy-screen" className="flex flex-col gap-4 px-4 pb-6 xl:px-0">
      <div className="pt-4">
        <ScreenTitle>Énergie</ScreenTitle>
      </div>
      {supplies.length > 1 && supply && (
        <Segmented label="Compteur" options={supplies} value={supply} onChange={setChosen} />
      )}
      {Panel && <Panel key={supply} />}
      <a
        href={routeHref({ screen: 'historique' })}
        data-testid="energy-history-link"
        className="flex min-h-14 items-center justify-between rounded-block bg-surface px-4 font-semibold text-ink no-underline"
      >
        Historique et comparaisons <span aria-hidden="true">›</span>
      </a>
    </div>
  );
};
