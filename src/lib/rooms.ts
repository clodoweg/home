/** rooms — A room's lights as one gauge: which lights, how bright, and the slug of its screen. */
import type { HAState } from '../services/api';

type Metadata = Record<string, { area: string; floor?: string; model: string }>;

const isUsable = (light: HAState) => light.state === 'on' || light.state === 'off';

/** On/off only: Home Assistant lists `onoff` as its sole colour mode. */
const isDimmable = (light: HAState) => {
  const modes = light.attributes.supported_color_modes;
  if (Array.isArray(modes)) return modes.some((mode) => mode !== 'onoff');
  return typeof light.attributes.brightness === 'number';
};

/**
 * State of a room's lights as one gauge: on when any is on, level = mean brightness of the lights
 * that are on (100 % for one without brightness), dimmable when any light dims. Unavailable
 * lights are left out.
 *
 * @param lights - The room's lights.
 * @returns Whether it is on, its level (0 to 100) and whether it dims.
 */
export function roomLevel(lights: HAState[]): { on: boolean; level: number; dimmable: boolean } {
  const usable = lights.filter(isUsable);
  const lit = usable.filter((light) => light.state === 'on');
  const percents = lit.map((light) => {
    const brightness = light.attributes.brightness;
    return typeof brightness === 'number' ? (brightness / 255) * 100 : 100;
  });
  const level =
    percents.length > 0
      ? Math.round(percents.reduce((sum, value) => sum + value, 0) / percents.length)
      : 0;
  return { on: lit.length > 0, level, dimmable: usable.some(isDimmable) };
}

/**
 * Slug of a room for its link (`#piece/salle-de-bain`).
 *
 * @param name - Room name.
 * @returns Lowercase, accent-free, words joined by dashes.
 */
export function roomSlug(name: string): string {
  return name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
    .split(/\s+/)
    .join('-');
}

/**
 * The lights of a room: its bulbs, or its room group when it has no bulb of its own.
 *
 * @param lights - Every light.
 * @param metadata - Area and model of each entity.
 * @param room - Room name.
 * @returns The room's lights.
 */
export function roomLights(lights: HAState[], metadata: Metadata, room: string): HAState[] {
  const inRoom = lights.filter((light) => (metadata[light.entity_id]?.area || 'Autres') === room);
  const bulbs = inRoom.filter((light) => metadata[light.entity_id]?.model !== 'Room');
  return bulbs.length > 0 ? bulbs : inRoom;
}

/** A scene as a room offers it: its entity and its name without the room's. */
export interface RoomScene {
  id: string;
  name: string;
}

/**
 * The scenes of a room, by name. Hue names each scene « <pièce> <scène> » in Home Assistant and
 * gives it the room as `group_name`; the area, when set, also counts.
 *
 * @param scenes - Every `scene.*` entity.
 * @param metadata - Area of each entity.
 * @param room - Room name.
 * @returns The room's scenes, sorted by name, without the room's name in front.
 */
export function roomScenes(scenes: HAState[], metadata: Metadata, room: string): RoomScene[] {
  const lower = room.toLowerCase();
  return scenes
    .filter((scene) => {
      const name = String(scene.attributes.friendly_name ?? '').toLowerCase();
      return (
        metadata[scene.entity_id]?.area === room ||
        String(scene.attributes.group_name ?? '').toLowerCase() === lower ||
        name.startsWith(`${lower} `)
      );
    })
    .map((scene) => {
      const full = String(scene.attributes.friendly_name ?? scene.entity_id);
      const ownName =
        typeof scene.attributes.name === 'string' && scene.attributes.name.trim()
          ? scene.attributes.name
          : full.toLowerCase().startsWith(`${lower} `)
            ? full.slice(room.length)
            : full;
      return { id: scene.entity_id, name: ownName.trim() };
    })
    .sort((a, b) => a.name.localeCompare(b.name, 'fr'));
}
