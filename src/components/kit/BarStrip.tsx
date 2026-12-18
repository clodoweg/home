/** BarStrip — A row of thin bars, one per day (energy, grams of food); unknown days leave a gap. */
import { cn } from '../../lib/utils';

interface BarStripProps {
  /** One value per slot, oldest first; null = unknown (no bar). */
  values: readonly (number | null)[];
  /** Draws the last bar in the accent colour (the latest day). */
  highlightLast?: boolean;
  /** What the bars show, for screen readers (the figures are written next to them). */
  label: string;
  className?: string;
}

/**
 * Bars scaled to the largest value, anchored to the bottom, 2 px apart.
 *
 * @param props - Values, highlight option, label and classes (height).
 * @returns The bars.
 */
export const BarStrip = ({ values, highlightLast = false, label, className }: BarStripProps) => {
  const max = Math.max(0, ...values.map((value) => value ?? 0));
  return (
    <div role="img" aria-label={label} className={cn('flex h-12 items-end gap-0.5', className)}>
      {values.map((value, index) => {
        const isLast = index === values.length - 1;
        return (
          <span
            // eslint-disable-next-line @eslint-react/no-array-index-key -- slots are positions (days), never reordered.
            key={index}
            data-bar={value === null ? 'unknown' : 'known'}
            className={cn(
              'flex-1 rounded-t-[3px]',
              highlightLast && isLast ? 'bg-accent' : 'bg-data',
            )}
            style={{ height: value === null || max === 0 ? 0 : `${(value / max) * 100}%` }}
          />
        );
      })}
    </div>
  );
};
