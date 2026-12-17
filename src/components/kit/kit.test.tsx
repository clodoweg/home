/** Kit tests — segmented choice, switch, stepper and bar strip. */
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { BarStrip } from './BarStrip';
import { Segmented } from './Segmented';
import { Stepper } from './Stepper';
import { Switch } from './Switch';

describe('Segmented', () => {
  it('marks the chosen option and reports a new one only', () => {
    const onChange = vi.fn();
    render(
      <Segmented
        label="Mode"
        value="off"
        onChange={onChange}
        options={[
          { value: 'away', label: 'Absence' },
          { value: 'off', label: 'Coupée' },
        ]}
      />,
    );
    expect(screen.getByRole('button', { name: 'Coupée' })).toHaveAttribute('aria-pressed', 'true');
    fireEvent.click(screen.getByRole('button', { name: 'Coupée' }));
    expect(onChange).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Absence' }));
    expect(onChange).toHaveBeenCalledWith('away');
  });
});

describe('Switch', () => {
  it('flips its state', () => {
    const onChange = vi.fn();
    render(<Switch checked={false} onChange={onChange} label="PC" />);
    const toggle = screen.getByRole('switch', { name: 'PC' });
    expect(toggle).toHaveAttribute('aria-checked', 'false');
    fireEvent.click(toggle);
    expect(onChange).toHaveBeenCalledWith(true);
  });
});

describe('Stepper', () => {
  it('moves by one step within the bounds', () => {
    const onChange = vi.fn();
    const format = (value: number) => `${value}°`;
    const { rerender } = render(
      <Stepper
        value={21.5}
        step={0.5}
        min={10}
        max={22}
        format={format}
        onChange={onChange}
        label="Consigne"
      />,
    );
    expect(screen.getByText('21.5°')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Monter, Consigne' }));
    expect(onChange).toHaveBeenLastCalledWith(22);
    fireEvent.click(screen.getByRole('button', { name: 'Baisser, Consigne' }));
    expect(onChange).toHaveBeenLastCalledWith(21);

    rerender(
      <Stepper
        value={22}
        step={0.5}
        min={10}
        max={22}
        format={format}
        onChange={onChange}
        label="Consigne"
      />,
    );
    expect(screen.getByRole('button', { name: 'Monter, Consigne' })).toBeDisabled();
  });
});

describe('BarStrip', () => {
  it('scales bars to the largest value and leaves unknown days empty', () => {
    const { container } = render(
      <BarStrip values={[5, null, 10]} highlightLast label="Électricité, 3 jours" />,
    );
    const bars = container.querySelectorAll<HTMLElement>('[data-bar]');
    expect(bars[0].style.height).toBe('50%');
    expect(bars[1]).toHaveAttribute('data-bar', 'unknown');
    expect(bars[1].style.height).toBe('0px');
    expect(bars[2].style.height).toBe('100%');
    expect(bars[2]).toHaveClass('bg-accent');
    expect(screen.getByRole('img', { name: 'Électricité, 3 jours' })).toBeInTheDocument();
  });
});
