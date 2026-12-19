/** ScenePicker tests — a tap activates a scene, the close button only when asked for. */
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { ScenePicker } from './ScenePicker';

const scenes = [
  { id: 'scene.chambre_nuit', name: 'Nuit' },
  { id: 'scene.chambre_lecture', name: 'Lecture' },
];

describe('ScenePicker', () => {
  it('activates the tapped scene and closes on ×', () => {
    const onPick = vi.fn();
    const onClose = vi.fn();
    render(<ScenePicker scenes={scenes} onPick={onPick} onClose={onClose} />);
    fireEvent.click(screen.getByRole('button', { name: 'Lecture' }));
    expect(onPick).toHaveBeenCalledWith(scenes[1]);
    fireEvent.click(screen.getByRole('button', { name: 'Fermer les scènes' }));
    expect(onClose).toHaveBeenCalledOnce();
  });

  it('has no close button without onClose', () => {
    render(<ScenePicker scenes={scenes} onPick={vi.fn()} />);
    expect(screen.queryByRole('button', { name: 'Fermer les scènes' })).toBeNull();
  });

  it('closes on a press outside it or on Escape, not on a press inside', () => {
    const onClose = vi.fn();
    render(
      <>
        <button type="button">Ailleurs</button>
        <ScenePicker scenes={scenes} onPick={vi.fn()} onClose={onClose} />
      </>,
    );
    fireEvent.pointerDown(screen.getByRole('button', { name: 'Nuit' }));
    expect(onClose).not.toHaveBeenCalled();
    fireEvent.pointerDown(screen.getByRole('button', { name: 'Ailleurs' }));
    expect(onClose).toHaveBeenCalledOnce();
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(onClose).toHaveBeenCalledTimes(2);
  });
});
