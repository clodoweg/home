/** Stepper — A value with − and + buttons (set temperature, light level). */

interface StepperProps {
  value: number;
  step: number;
  min: number;
  max: number;
  format: (value: number) => string;
  onChange: (value: number) => void;
  /** What the value is, for screen readers (« Consigne »). */
  label: string;
}

/**
 * The formatted value between − and +; each press moves by one step, within the bounds.
 *
 * @param props - Value, step, bounds, formatter, change callback and label.
 * @returns The control.
 */
export const Stepper = ({ value, step, min, max, format, onChange, label }: StepperProps) => {
  const move = (delta: number) => {
    // Rounded to the step: 21.5 + 0.5 must not become 21.999….
    const next = Math.round((value + delta) / step) * step;
    onChange(Math.min(max, Math.max(min, next)));
  };
  const buttonClass =
    'flex size-11 items-center justify-center rounded-full bg-canvas text-xl font-semibold disabled:opacity-40';
  return (
    <div role="group" aria-label={label} className="flex items-center gap-3">
      <button
        type="button"
        aria-label={`Baisser, ${label}`}
        disabled={value <= min}
        onClick={() => move(-step)}
        className={buttonClass}
      >
        −
      </button>
      <span aria-live="polite" className="min-w-14 text-center text-[22px] font-bold">
        {format(value)}
      </span>
      <button
        type="button"
        aria-label={`Monter, ${label}`}
        disabled={value >= max}
        onClick={() => move(step)}
        className={buttonClass}
      >
        +
      </button>
    </div>
  );
};
