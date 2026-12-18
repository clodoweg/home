/** Switch — On / off switch (plugs, visibility settings). */
import { cn } from '../../lib/utils';

interface SwitchProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  /** What the switch turns on, for screen readers. */
  label: string;
  /** While an action is under way (push subscription). */
  disabled?: boolean;
  className?: string;
  'data-testid'?: string;
}

/**
 * A `role="switch"` button, accent when on.
 *
 * @param props - State, change callback, accessible label, disabled state, classes and test id.
 * @returns The switch.
 */
export const Switch = ({ checked, onChange, label, disabled, className, ...rest }: SwitchProps) => (
  <button
    type="button"
    role="switch"
    aria-checked={checked}
    aria-label={label}
    disabled={disabled}
    data-testid={rest['data-testid']}
    onClick={() => onChange(!checked)}
    className={cn(
      'relative h-[30px] w-[50px] shrink-0 rounded-full transition-colors disabled:opacity-50',
      checked ? 'bg-accent' : 'bg-line',
      className,
    )}
  >
    <span
      aria-hidden="true"
      className={cn(
        'absolute top-[3px] size-6 rounded-full bg-surface transition-[left]',
        checked ? 'left-[23px]' : 'left-[3px]',
      )}
    />
  </button>
);
