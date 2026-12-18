/** ScenePicker — The scenes of a room as buttons: a tap activates one. */
import type { RoomScene } from '../../lib/rooms';

interface ScenePickerProps {
  scenes: RoomScene[];
  onPick: (scene: RoomScene) => void;
  /** Shows a close button when set. */
  onClose?: () => void;
  'data-testid'?: string;
}

/**
 * Buttons of a room's scenes.
 *
 * @param props - The scenes, what a tap does, and an optional close action.
 * @returns The list of scenes.
 */
export const ScenePicker = ({ scenes, onPick, onClose, ...rest }: ScenePickerProps) => (
  <div role="group" aria-label="Scènes" className="flex flex-wrap gap-1.5" {...rest}>
    {scenes.map((scene) => (
      <button
        key={scene.id}
        type="button"
        onClick={() => onPick(scene)}
        className="min-h-11 rounded-row bg-surface px-3.5 text-sm font-semibold text-ink"
      >
        {scene.name}
      </button>
    ))}
    {onClose && (
      <button
        type="button"
        aria-label="Fermer les scènes"
        onClick={onClose}
        className="min-h-11 w-11 rounded-row text-xl text-muted"
      >
        ×
      </button>
    )}
  </div>
);
