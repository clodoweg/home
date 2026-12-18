/** RoomGauge tests — a tap toggles the room, a horizontal drag sets its level, small moves stay taps. */
import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { RoomGauge } from './RoomGauge';

const onToggle = vi.fn();
const onLevel = vi.fn();

const renderGauge = (dimmable = true) => {
  render(
    <RoomGauge
      name="Salon"
      level={70}
      on
      dimmable={dimmable}
      onToggle={onToggle}
      onLevel={onLevel}
    />,
  );
  const gauge = screen.getByRole('button', { name: /Salon/ });
  gauge.getBoundingClientRect = () =>
    ({ left: 0, width: 200, top: 0, height: 58, right: 200, bottom: 58 }) as DOMRect;
  gauge.setPointerCapture = vi.fn();
  return gauge;
};

/** Presses at `from`, moves to `to`, releases, then the browser's click. */
const drag = (gauge: HTMLElement, from: number, to: number) => {
  fireEvent.pointerDown(gauge, { clientX: from, pointerId: 1 });
  fireEvent.pointerMove(gauge, { clientX: to, pointerId: 1 });
  fireEvent.pointerUp(gauge, { clientX: to, pointerId: 1 });
  fireEvent.click(gauge);
};

beforeEach(() => {
  onToggle.mockClear();
  onLevel.mockClear();
});

describe('RoomGauge', () => {
  it('toggles the room on a tap, and says whether it is on', () => {
    const gauge = renderGauge();
    expect(gauge).toHaveAttribute('aria-pressed', 'true');
    expect(gauge).toHaveTextContent('70 %');
    drag(gauge, 50, 50);
    expect(onToggle).toHaveBeenCalledTimes(1);
    expect(onLevel).not.toHaveBeenCalled();
  });

  it('keeps a move of 4 px a tap', () => {
    const gauge = renderGauge();
    drag(gauge, 50, 54);
    expect(onToggle).toHaveBeenCalledTimes(1);
    expect(onLevel).not.toHaveBeenCalled();
  });

  it('sets the level on release after a horizontal drag, without toggling', () => {
    const gauge = renderGauge();
    drag(gauge, 0, 60);
    expect(onLevel).toHaveBeenCalledWith(30);
    expect(onToggle).not.toHaveBeenCalled();
  });

  it('shows the level under the finger while dragging', () => {
    const gauge = renderGauge();
    fireEvent.pointerDown(gauge, { clientX: 0, pointerId: 1 });
    fireEvent.pointerMove(gauge, { clientX: 100, pointerId: 1 });
    expect(gauge).toHaveTextContent('50 %');
    expect(onLevel).not.toHaveBeenCalled();
  });

  it('ignores a drag on a light without dimmer', () => {
    const gauge = renderGauge(false);
    drag(gauge, 0, 60);
    expect(onLevel).not.toHaveBeenCalled();
    expect(onToggle).not.toHaveBeenCalled();
  });

  it('changes the level with the arrow keys', () => {
    const gauge = renderGauge();
    fireEvent.keyDown(gauge, { key: 'ArrowRight' });
    expect(onLevel).toHaveBeenCalledWith(80);
    fireEvent.keyDown(gauge, { key: 'ArrowLeft' });
    expect(onLevel).toHaveBeenCalledWith(60);
  });

  it('says « Éteint » for a room off', () => {
    render(
      <RoomGauge
        name="Cuisine"
        level={0}
        on={false}
        dimmable
        onToggle={onToggle}
        onLevel={onLevel}
        detailHref="#piece/cuisine"
      />,
    );
    expect(screen.getByRole('button', { name: /Cuisine/ })).toHaveTextContent('Éteint');
    expect(screen.getByRole('link', { name: 'Détails, Cuisine' })).toHaveAttribute(
      'href',
      '#piece/cuisine',
    );
  });

  describe('long press', () => {
    const onLongPress = vi.fn();
    const renderWithLongPress = () => {
      render(
        <RoomGauge
          name="Chambre"
          level={0}
          on={false}
          dimmable
          onToggle={onToggle}
          onLevel={onLevel}
          onLongPress={onLongPress}
        />,
      );
      return screen.getByRole('button', { name: /Chambre/ });
    };

    beforeEach(() => {
      onLongPress.mockClear();
      vi.useFakeTimers();
    });
    afterEach(() => vi.useRealTimers());

    it('asks for the scenes after a held press, without toggling', () => {
      const gauge = renderWithLongPress();
      fireEvent.pointerDown(gauge, { clientX: 10, pointerId: 1 });
      act(() => vi.advanceTimersByTime(500));
      fireEvent.pointerUp(gauge, { clientX: 10, pointerId: 1 });
      fireEvent.click(gauge);
      expect(onLongPress).toHaveBeenCalledOnce();
      expect(onToggle).not.toHaveBeenCalled();
    });

    it('stays a tap when released early', () => {
      const gauge = renderWithLongPress();
      fireEvent.pointerDown(gauge, { clientX: 10, pointerId: 1 });
      fireEvent.pointerUp(gauge, { clientX: 10, pointerId: 1 });
      fireEvent.click(gauge);
      act(() => vi.advanceTimersByTime(1000));
      expect(onLongPress).not.toHaveBeenCalled();
      expect(onToggle).toHaveBeenCalledOnce();
    });

    it('opens on a right click, and the next tap still toggles', () => {
      const gauge = renderWithLongPress();
      fireEvent.pointerDown(gauge, { clientX: 10, pointerId: 1 });
      fireEvent.contextMenu(gauge);
      fireEvent.pointerUp(gauge, { clientX: 10, pointerId: 1 });
      expect(onLongPress).toHaveBeenCalledOnce();
      fireEvent.pointerDown(gauge, { clientX: 10, pointerId: 1 });
      fireEvent.pointerUp(gauge, { clientX: 10, pointerId: 1 });
      fireEvent.click(gauge);
      expect(onToggle).toHaveBeenCalledOnce();
    });
  });
});
