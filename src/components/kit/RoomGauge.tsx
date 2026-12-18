/**
 * RoomGauge — A room's lights as one wide button filled to its level: a tap toggles the room, a
 * horizontal drag sets the level (released = sent), vertical moves keep scrolling the page.
 */
import { useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';

import { levelFromPointer } from './gauge';

/** Horizontal move (px) before a press becomes a drag: below it, a shaky tap stays a tap. */
const DRAG_THRESHOLD = 8;
const KEY_STEP = 10;

interface RoomGaugeProps {
  name: string;
  /** Level shown, 0 to 100. */
  level: number;
  on: boolean;
  /** False for on/off lights: the drag does nothing. */
  dimmable: boolean;
  onToggle: () => void;
  onLevel: (level: number) => void;
  /** Link to the room's screen, shown as a `›` button next to the gauge. */
  detailHref?: string;
}

/**
 * Gauge of a room's lights.
 *
 * @param props - Room name, level, state, callbacks and detail link.
 * @returns The gauge and its detail link.
 */
export const RoomGauge = ({
  name,
  level,
  on,
  dimmable,
  onToggle,
  onLevel,
  detailHref,
}: RoomGaugeProps) => {
  const [dragLevel, setDragLevel] = useState<number | null>(null);
  const startXRef = useRef<number | null>(null);
  const draggedRef = useRef(false);

  const pointerLevel = (event: PointerEvent<HTMLButtonElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    return levelFromPointer(event.clientX - box.left, box.width);
  };

  const onPointerDown = (event: PointerEvent<HTMLButtonElement>) => {
    startXRef.current = event.clientX;
    draggedRef.current = false;
  };

  const onPointerMove = (event: PointerEvent<HTMLButtonElement>) => {
    if (startXRef.current === null) return;
    if (!draggedRef.current && Math.abs(event.clientX - startXRef.current) < DRAG_THRESHOLD) return;
    if (!draggedRef.current) {
      draggedRef.current = true;
      event.currentTarget.setPointerCapture?.(event.pointerId);
    }
    if (dimmable) setDragLevel(pointerLevel(event));
  };

  const onPointerUp = (event: PointerEvent<HTMLButtonElement>) => {
    if (startXRef.current === null) return;
    startXRef.current = null;
    setDragLevel(null);
    if (draggedRef.current && dimmable) onLevel(pointerLevel(event));
  };

  const onClick = () => {
    // The click that ends a drag is not a tap.
    if (draggedRef.current) {
      draggedRef.current = false;
      return;
    }
    onToggle();
  };

  const onKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (!dimmable) return;
    const delta = { ArrowRight: KEY_STEP, ArrowLeft: -KEY_STEP }[event.key];
    if (delta === undefined) return;
    event.preventDefault();
    onLevel(Math.min(100, Math.max(0, level + delta)));
  };

  const shown = dragLevel ?? (on ? level : 0);

  return (
    <div className="flex gap-1.5">
      <button
        type="button"
        aria-pressed={on}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={() => {
          startXRef.current = null;
          setDragLevel(null);
        }}
        onClick={onClick}
        onKeyDown={onKeyDown}
        className="relative flex h-[58px] flex-1 touch-pan-y items-center justify-between overflow-hidden rounded-row bg-surface px-4 text-ink select-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:outline-none"
      >
        <span
          aria-hidden="true"
          className="absolute inset-y-0 left-0 bg-gauge"
          style={{ width: `${shown}%` }}
        />
        <span className="relative text-base font-semibold">{name}</span>
        <span className="relative text-sm text-muted">
          {shown === 0 ? 'Éteint' : dimmable ? `${shown} %` : 'Allumé'}
        </span>
      </button>
      {detailHref && (
        <a
          href={detailHref}
          aria-label={`Détails, ${name}`}
          className="flex w-12 shrink-0 items-center justify-center rounded-row bg-surface text-[22px] text-muted no-underline"
        >
          ›
        </a>
      )}
    </div>
  );
};
