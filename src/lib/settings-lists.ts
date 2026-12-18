/** settings-lists — Rooms and temperature sensors the settings let the user show or hide, hidden ones included. */
import type { HAState } from '../services/api';
import { listTemperatureSensors } from './temperature-sensors';

type Metadata = Record<string, { area: string; floor?: string; model: string }>;

/** A temperature sensor as the settings list it. */
export interface SettingsSensor {
  id: string;
  name: string;
  area: string;
}

/**
 * Every room with lights or a temperature sensor, and every temperature sensor, whatever the
 * user hid: the settings are where they are shown again.
 *
 * @param args - Lights, sensors, their metadata and the user's room and floor order.
 * @returns Rooms (user's order first, then by name) and sensors (floor then room).
 */
export function settingsLists({
  lights,
  sensors,
  metadata,
  roomOrder,
  floorOrder,
}: {
  lights: HAState[];
  sensors: HAState[];
  metadata: Metadata;
  roomOrder: string[];
  floorOrder: string[];
}): { rooms: string[]; sensors: SettingsSensor[] } {
  const rows = listTemperatureSensors({
    data: sensors,
    metadata,
    isSensorHidden: () => false,
    isRoomHidden: () => false,
    roomOrder,
    floorOrder,
  });
  const names = new Set([
    ...lights.map((light) => metadata[light.entity_id]?.area || 'Autres'),
    ...rows.map((row) => row.area),
  ]);
  const rank = (room: string) => {
    const index = roomOrder.indexOf(room);
    return index === -1 ? Number.MAX_SAFE_INTEGER : index;
  };
  const rooms = [...names].sort((a, b) => rank(a) - rank(b) || a.localeCompare(b, 'fr'));
  return {
    rooms,
    sensors: rows.map((row) => ({ id: row.tempId, name: row.name, area: row.area })),
  };
}
