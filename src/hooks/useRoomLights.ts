/** useRoomLights — The rooms of the lights (hidden ones left out, in the user's order) as gauges, with their actions. */
import { useCallback, useMemo } from 'react';

import { useWidgetPreferences } from '../context/WidgetPreferencesContext';
import { summarizeHome } from '../lib/home-summary';
import { roomLevel, roomLights, roomScenes, roomSlug, type RoomScene } from '../lib/rooms';
import type { HAState } from '../services/api';
import { useHAData } from './useHAData';
import { useLights } from './useLights';

/** A room as the home screen shows it. */
export interface RoomRow {
  name: string;
  slug: string;
  on: boolean;
  level: number;
  dimmable: boolean;
  /** The room's lights (its bulbs, or its group alone). */
  lights: HAState[];
  turnOnIds: string[];
  turnOffIds: string[];
  /** The room's scenes (Hue), by name. */
  scenes: RoomScene[];
}

const EMPTY: HAState[] = [];

/**
 * Rooms of lights with toggle, level, scene and « all off » actions; the actions only reach the rooms
 * shown (hidden rooms stay as they are). Brightness is sent as Home Assistant's 0-255.
 *
 * @returns The rooms and their actions.
 */
export function useRoomLights() {
  const { data } = useHAData();
  const { isRoomHidden, roomOrder, floorOrder } = useWidgetPreferences();
  const all = data?.all ?? EMPTY;
  const lights = data?.lights ?? EMPTY;
  const scenes = data?.scenes ?? EMPTY;
  const metadata = useMemo(() => data?.metadata ?? {}, [data?.metadata]);
  const { handleToggleLight, handleSetBrightness, handleActivateScene } = useLights({
    lights,
    metadata,
  });

  const rooms = useMemo<RoomRow[]>(() => {
    const { roomList } = summarizeHome({
      all,
      lights,
      weather: EMPTY,
      metadata,
      isRoomHidden,
      roomOrder,
      floorOrder,
    }).lights;
    return roomList.map((room) => {
      const ofRoom = roomLights(lights, metadata, room.name);
      return {
        ...roomLevel(ofRoom),
        name: room.name,
        slug: roomSlug(room.name),
        lights: ofRoom,
        turnOnIds: room.turnOnIds,
        turnOffIds: room.turnOffIds,
        scenes: roomScenes(scenes, metadata, room.name),
      };
    });
  }, [all, lights, scenes, metadata, isRoomHidden, roomOrder, floorOrder]);

  const toggleRoom = useCallback(
    (room: RoomRow) =>
      (room.on ? room.turnOffIds : room.turnOnIds).forEach((id) => handleToggleLight(id)),
    [handleToggleLight],
  );

  const setRoomLevel = useCallback(
    (room: RoomRow, level: number) => {
      if (level === 0) {
        room.turnOffIds.forEach((id) => handleToggleLight(id));
        return;
      }
      const brightness = Math.round((level / 100) * 255);
      room.lights.forEach((light) => handleSetBrightness(light.entity_id, brightness));
    },
    [handleToggleLight, handleSetBrightness],
  );

  const activateScene = useCallback(
    (room: RoomRow, scene: RoomScene) =>
      handleActivateScene(
        scene.id,
        scene.name,
        room.lights.map((light) => light.entity_id),
      ),
    [handleActivateScene],
  );

  const allOff = useCallback(
    () => rooms.flatMap((room) => room.turnOffIds).forEach((id) => handleToggleLight(id)),
    [rooms, handleToggleLight],
  );

  return {
    rooms,
    toggleRoom,
    setRoomLevel,
    activateScene,
    allOff,
    toggleLight: handleToggleLight,
  };
}
