/** ClimateChart — A room's last 24 h, temperature and humidity on one chart with two axes, midnight and noon marks, legend and a hover readout. */
import { useState, type PointerEvent } from 'react';

import { niceTicks } from '../../lib/chart-ticks';
import { cn } from '../../lib/utils';

const HOURS = 24;
const HOUR_MS = 3_600_000;

/** One measure of the chart, with its own vertical axis (the first on the left, the second on the right). */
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

/** Position (0..1 of the window) of each midnight and noon in the last 24 h. */
function dayMarks(now: number): { at: number; label: string }[] {
  const start = now - HOURS * HOUR_MS;
  const mark = new Date(start);
  mark.setMinutes(0, 0, 0);
  mark.setHours(mark.getHours() < 12 ? 12 : 24);
  const marks: { at: number; label: string }[] = [];
  for (; mark.getTime() < now; mark.setHours(mark.getHours() + 12)) {
    marks.push({
      at: (mark.getTime() - start) / (HOURS * HOUR_MS),
      label: mark.getHours() === 0 ? 'minuit' : 'midi',
    });
  }
  return marks;
}

/** Vertical scale of a series: round ticks and the position (0 top, 100 bottom) of a value. */
function scaleOf(series: ClimateSeries) {
  const range = series.band ? [...series.values, ...series.band] : series.values;
  const ticks = niceTicks(Math.min(...range), Math.max(...range));
  const low = ticks[0];
  const high = ticks[ticks.length - 1];
  return { ticks, y: (value: number) => 100 - ((value - low) / (high - low)) * 100 };
}

const linePoints = (series: ClimateSeries, y: (value: number) => number) => {
  const offset = HOURS + 1 - series.values.length;
  return series.values
    .map(
      (value, index) => `${(((offset + index) / HOURS) * 100).toFixed(2)},${y(value).toFixed(2)}`,
    )
    .join(' ');
};

const describe = (series: ClimateSeries) =>
  `${series.label} de ${formatValue(Math.min(...series.values), series)} à ${formatValue(Math.max(...series.values), series)}, ${formatValue(series.values[series.values.length - 1], series)} maintenant`;

const Axis = ({ series, side }: { series: ClimateSeries; side: 'left' | 'right' }) => {
  const { ticks, y } = scaleOf(series);
  return (
    <div
      className={cn(
        'relative text-xs text-muted tabular-nums',
        side === 'left' ? 'text-right' : 'text-left',
      )}
      aria-hidden="true"
    >
      {ticks.map((tick) => (
        <span
          key={tick}
          className={cn('absolute -translate-y-1/2', side === 'left' ? 'right-0' : 'left-0')}
          style={{ top: `${y(tick)}%` }}
        >
          {formatValue(tick, { ...series, decimals: 1 })}
        </span>
      ))}
    </div>
  );
};

/**
 * Temperature and humidity of the last 24 h on one chart: the first series on the left axis, the
 * second on the right one, a light dashed line at each midnight and noon, a legend saying which
 * axis is whose, and the values of the hour under the pointer (or finger).
 *
 * @param props - The series (temperature first; those without two readings are left out), the current time and a test id.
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
  const drawn = series.filter((item) => item.values.length > 1).slice(0, 2);
  if (drawn.length === 0) return null;
  const scales = drawn.map(scaleOf);
  const marks = dayMarks(now);
  const band = drawn[0].band;
  const columns = drawn.length > 1 ? 'grid-cols-[2.5rem_1fr_2.5rem]' : 'grid-cols-[2.5rem_1fr]';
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
  const handleMove = (event: PointerEvent<HTMLDivElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    setHoverSlot(Math.round(((event.clientX - box.left) / box.width) * HOURS));
  };

  return (
    <figure data-testid={testId} className="flex flex-col gap-2">
      <figcaption className="flex min-h-5 flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted">
        {drawn.map((item, index) => (
          <span key={item.label} className="flex items-center gap-1.5">
            <span className={cn('h-0.5 w-3 rounded-full bg-current', item.colorClass)} />
            {item.label} ({item.unit}
            {drawn.length > 1 && (index === 0 ? ', à gauche' : ', à droite')})
          </span>
        ))}
        <span aria-live="polite" className="ml-auto font-semibold text-ink tabular-nums">
          {readout && `${hourLabel(now, hoverSlot ?? HOURS)} : ${readout}`}
        </span>
      </figcaption>
      <div className={cn('grid gap-x-2 py-2', columns)}>
        <Axis series={drawn[0]} side="left" />
        <div
          role="img"
          aria-label={`Sur 24 heures : ${drawn.map(describe).join(' ; ')}`}
          className="relative h-32 touch-pan-y"
          onPointerMove={handleMove}
          onPointerDown={handleMove}
          onPointerLeave={() => setHoverSlot(null)}
        >
          <svg
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
            className="block size-full overflow-visible"
          >
            {band && (
              <rect
                x={0}
                y={scales[0].y(band[1])}
                width={100}
                height={scales[0].y(band[0]) - scales[0].y(band[1])}
                className="fill-comfort"
              />
            )}
            {scales[0].ticks.map((tick) => (
              <line
                key={tick}
                x1={0}
                x2={100}
                y1={scales[0].y(tick)}
                y2={scales[0].y(tick)}
                className="stroke-line"
                strokeWidth={1}
                vectorEffect="non-scaling-stroke"
              />
            ))}
            {marks.map((mark) => (
              <line
                key={mark.at}
                data-testid="climate-chart-day-mark"
                x1={mark.at * 100}
                x2={mark.at * 100}
                y1={0}
                y2={100}
                className="stroke-muted opacity-40"
                strokeWidth={1}
                strokeDasharray="3 3"
                vectorEffect="non-scaling-stroke"
              />
            ))}
            {drawn.map((item, index) => (
              <polyline
                key={item.label}
                points={linePoints(item, scales[index].y)}
                className={item.colorClass}
                fill="none"
                stroke="currentColor"
                strokeWidth={2}
                strokeLinecap="round"
                strokeLinejoin="round"
                vectorEffect="non-scaling-stroke"
              />
            ))}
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
          {hoverSlot !== null &&
            drawn.map((item, index) => {
              const value = valueAt(item, hoverSlot);
              return value === undefined ? null : (
                // Drawn in HTML: an SVG circle would be squashed by the stretched viewBox.
                <span
                  key={item.label}
                  className={cn(
                    'absolute size-2 -translate-1/2 rounded-full bg-current ring-2 ring-surface',
                    item.colorClass,
                  )}
                  style={{
                    left: `${(hoverSlot / HOURS) * 100}%`,
                    top: `${scales[index].y(value)}%`,
                  }}
                />
              );
            })}
        </div>
        {drawn[1] && <Axis series={drawn[1]} side="right" />}
      </div>
      <div className={cn('grid gap-x-2 text-xs text-muted', columns)} aria-hidden="true">
        <span />
        <div className="relative h-4">
          {marks.map((mark) => (
            <span
              key={mark.at}
              className="absolute -translate-x-1/2"
              style={{ left: `${mark.at * 100}%` }}
            >
              {mark.label}
            </span>
          ))}
          {/* « maintenant » only where a midnight or noon label would not run into it. */}
          {marks.every((mark) => mark.at < 0.75) && (
            <span className="absolute right-0">maintenant</span>
          )}
        </div>
      </div>
    </figure>
  );
};
