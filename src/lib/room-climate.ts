/** room-climate — The air conditioner of a room (never the spa's thermostat), and the names of its modes. */
import { SPA_ENTITIES } from '../constants/entities';
import type { HAState } from '../services/api';

type Metadata = Record<string, { area: string; floor?: string; model: string }>;

/**
 * The `climate.*` entity of a room, the spa's thermostat excluded.
 *
 * @param all - Every Home Assistant entity.
 * @param metadata - Area of each entity.
 * @param room - Room name.
 * @returns The entity, or null when the room has none.
 */
export function climateOfRoom(all: HAState[], metadata: Metadata, room: string): HAState | null {
  return (
    all.find(
      (entity) =>
        entity.entity_id.startsWith('climate.') &&
        entity.entity_id !== SPA_ENTITIES.climate &&
        metadata[entity.entity_id]?.area === room,
    ) ?? null
  );
}

const MODE_LABELS: Record<string, string> = {
  off: 'Arrêt',
  cool: 'Froid',
  heat: 'Chaud',
  dry: 'Sec',
  fan_only: 'Ventil.',
  auto: 'Auto',
  heat_cool: 'Auto',
};

/**
 * Short French name of an HVAC mode.
 *
 * @param mode - Home Assistant `hvac_mode`.
 * @returns The label, or the mode itself when unknown.
 */
export function hvacModeLabel(mode: string): string {
  return MODE_LABELS[mode] ?? mode;
}
