/** ClimateChart — A room's last 24 h, temperature and humidity in two stacked panels with axes, legend and a hover readout. */
import { useState, type PointerEvent } from 'react';

import { niceTicks } from '../../lib/chart-ticks';
import { cn } from '../../lib/utils';

const HOURS = 24;
const HOUR_MS = 3_600_000;

/** One measure of the chart: its own panel and vertical axis (never two scales on one axis). */
export interface ClimateSeries {
  /** Legend name (« Température »). */
  label: string;
  /** Unit written after each value (« ° », « % »). */
  unit: string;
  /** Hourly values, oldest first, the last one now (`hourlyReadings`). */
  values: number[];
  decimals: number;
  /** Text colour class of the line (`text-accent`, `text-humidity`). */
  colorClass: string;
  /** Comfort band (low, high), shaded behind the line. */
  band?: readonly [number, number];
}

const formatValue = (value: number, series: ClimateSeries) =>
  `${value.toLocaleString('fr-FR', { maximumFractionDigits: series.decimals })}${series.unit === '°' ? '°' : ` ${series.unit}`}`;

/** Value of a series at an hour slot (0 = 24 h ago, 24 = now), or undefined before its first reading. */
const valueAt = (series: ClimateSeries, slot: number) =>
  series.values[slot - (HOURS + 1 - series.values.length)];

const hourLabel = (now: number, slot: number) =>
  `${new Date(now - (HOURS - slot) * HOUR_MS).getHours()} h`;

const Panel = ({
  series,
  hoverSlot,
  onHover,
}: {
  series: ClimateSeries;
  hoverSlot: number | null;
  onHover: (slot: number | null) => void;
}) => {
  const scale = series.band ? [...series.values, ...series.band] : series.values;
  const ticks = niceTicks(Math.min(...scale), Math.max(...scale));
  const low = ticks[0];
  const high = ticks[ticks.length - 1];
  const y = (value: number) => 100 - ((value - low) / (high - low)) * 100;
  const offset = HOURS + 1 - series.values.length;
  const points = series.values
    .map(
      (value, index) => `${(((offset + index) / HOURS) * 100).toFixed(2)},${y(value).toFixed(2)}`,
    )
    .join(' ');
  const handleMove = (event: PointerEvent<HTMLDivElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    onHover(Math.round(((event.clientX - box.left) / box.width) * HOURS));
  };
  const min = Math.min(...series.values);
  const max = Math.max(...series.values);

  return (
    <div className="grid grid-cols-[2.5rem_1fr] gap-x-2 py-2">
      <div className="relative text-right text-xs text-muted tabular-nums" aria-hidden="true">
        {ticks.map((tick) => (
          <span
            key={tick}
            className="absolute right-0 -translate-y-1/2"
            style={{ top: `${y(tick)}%` }}
          >
            {formatValue(tick, { ...series, decimals: 1 })}
          </span>
        ))}
      </div>
      <div
        role="img"
        aria-label={`${series.label} sur 24 heures : de ${formatValue(min, series)} à ${formatValue(max, series)}, ${formatValue(series.values[series.values.length - 1], series)} maintenant`}
        className={cn('relative h-24 touch-pan-y', series.colorClass)}
        onPointerMove={handleMove}
        onPointerDown={handleMove}
        onPointerLeave={() => onHover(null)}
      >
        <svg
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          className="block size-full overflow-visible"
        >
          {series.band && (
            <rect
              x={0}
              y={y(series.band[1])}
              width={100}
              height={y(series.band[0]) - y(series.band[1])}
              className="fill-comfort"
            />
          )}
          {ticks.map((tick) => (
            <line
              key={tick}
              x1={0}
              x2={100}
              y1={y(tick)}
              y2={y(tick)}
              className="stroke-line"
              strokeWidth={1}
              vectorEffect="non-scaling-stroke"
            />
          ))}
          <polyline
            points={points}
            fill="none"
            stroke="currentColor"
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
            vectorEffect="non-scaling-stroke"
          />
          {hoverSlot !== null && (
            <line
              x1={(hoverSlot / HOURS) * 100}
              x2={(hoverSlot / HOURS) * 100}
              y1={0}
              y2={100}
              className="stroke-muted"
              strokeWidth={1}
              vectorEffect="non-scaling-stroke"
            />
          )}
        </svg>
        {hoverSlot !== null && valueAt(series, hoverSlot) !== undefined && (
          // Drawn in HTML: an SVG circle would be squashed by the stretched viewBox.
          <span
            className="absolute size-2 -translate-1/2 rounded-full bg-current ring-2 ring-surface"
            style={{
              left: `${(hoverSlot / HOURS) * 100}%`,
              top: `${y(valueAt(series, hoverSlot) ?? 0)}%`,
            }}
          />
        )}
      </div>
    </div>
  );
};

/**
 * Temperature and humidity of the last 24 h: one panel per measure, each with its own axis, a
 * shared hour axis, a legend, and the values of the hour under the pointer (or finger).
 *
 * @param props - The series (those without two readings are left out), the current time and a test id.
 * @returns The chart, or nothing without any series to draw.
 */
export const ClimateChart = ({
  series,
  now,
  'data-testid': testId,
}: {
  series: ClimateSeries[];
  now: number;
  'data-testid'?: string;
}) => {
  const [hoverSlot, setHoverSlot] = useState<number | null>(null);
  const drawn = series.filter((item) => item.values.length > 1);
  if (drawn.length === 0) return null;
  const readout =
    hoverSlot === null
      ? null
      : drawn
          .map((item) => {
            const value = valueAt(item, hoverSlot);
            return value === undefined ? null : formatValue(value, item);
          })
          .filter(Boolean)
          .join(', ');

  return (
    <figure data-testid={testId} className="flex flex-col gap-2">
      <figcaption className="flex min-h-5 flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted">
        {drawn.map((item) => (
          <span key={item.label} className="flex items-center gap-1.5">
            <span className={cn('h-0.5 w-3 rounded-full bg-current', item.colorClass)} />
            {item.label} ({item.unit})
          </span>
        ))}
        <span aria-live="polite" className="ml-auto font-semibold text-ink tabular-nums">
          {readout && `${hourLabel(now, hoverSlot ?? HOURS)} : ${readout}`}
        </span>
      </figcaption>
      {drawn.map((item) => (
        <Panel key={item.label} series={item} hoverSlot={hoverSlot} onHover={setHoverSlot} />
      ))}
      <div className="grid grid-cols-[2.5rem_1fr] gap-x-2 text-xs text-muted" aria-hidden="true">
        <span />
        <div className="relative h-4">
          {[0, 8, 16, 24].map((slot) => (
            <span
              key={slot}
              className={cn(
                'absolute',
                slot === 0 ? 'left-0' : slot === HOURS ? 'right-0' : '-translate-x-1/2',
              )}
              style={
                slot === 0 || slot === HOURS ? undefined : { left: `${(slot / HOURS) * 100}%` }
              }
            >
              {slot === HOURS ? 'maintenant' : hourLabel(now, slot)}
            </span>
          ))}
        </div>
      </div>
    </figure>
  );
};
