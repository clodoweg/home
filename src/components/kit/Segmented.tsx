/** Segmented — Choice between a few options in one pill row (alarm mode, period, theme). */
import { cn } from '../../lib/utils';

interface SegmentedProps<T extends string> {
  options: readonly { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
  /** Name of the choice, for screen readers. */
  label: string;
  className?: string;
}

/**
 * Pill row of options; the chosen one is dark. A group of pressed / unpressed buttons.
 *
 * @param props - Options, value, change callback, accessible label and classes.
 * @returns The control.
 */
export const Segmented = <T extends string>({
  options,
  value,
  onChange,
  label,
  className,
}: SegmentedProps<T>) => (
  <div
    role="group"
    aria-label={label}
    className={cn('flex gap-1 rounded-full bg-canvas p-1', className)}
  >
    {options.map((option) => {
      const active = option.value === value;
      return (
        <button
          key={option.value}
          type="button"
          aria-pressed={active}
          onClick={() => {
            if (!active) onChange(option.value);
          }}
          className={cn(
            'min-h-10 flex-1 rounded-full px-3 text-sm font-semibold',
            active ? 'bg-ink text-surface' : 'text-ink',
          )}
        >
          {option.label}
        </button>
      );
    })}
  </div>
);
