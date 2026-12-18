/** useHouseTemperatures — The temperature sensors shown (hidden ones left out), split indoors / outdoors, and the living room. */
import { useMemo } from 'react';

import { useWidgetPreferences } from '../context/WidgetPreferencesContext';
import { isOutdoorFloor } from '../lib/floors';
import { listTemperatureSensors, type TemperatureSensorRow } from '../lib/temperature-sensors';
import { useHAData } from './useHAData';

const isOutdoor = (row: TemperatureSensorRow) =>
  isOutdoorFloor(row.floor) || isOutdoorFloor(row.area);

/**
 * Sensors as the temperature list shows them: indoor rows in the user's order, the house's own
 * outdoor sensor, and the living room (the room called « Salon », else the first indoor sensor).
 *
 * @returns Indoor rows, outdoor row and living room row (each may be missing).
 */
export function useHouseTemperatures() {
  const { data } = useHAData();
  const { isSensorHidden, isRoomHidden, roomOrder, floorOrder } = useWidgetPreferences();
  const sensors = data?.sensors;
  const metadata = data?.metadata;

  return useMemo(() => {
    const rows = listTemperatureSensors({
      data: sensors ?? [],
      metadata: metadata ?? {},
      isSensorHidden,
      isRoomHidden,
      roomOrder,
      floorOrder,
    });
    const indoor = rows.filter((row) => !isOutdoor(row));
    return {
      indoor,
      outdoor: rows.find(isOutdoor) ?? null,
      living: indoor.find((row) => row.area.toLowerCase() === 'salon') ?? indoor[0] ?? null,
    };
  }, [sensors, metadata, isSensorHidden, isRoomHidden, roomOrder, floorOrder]);
}
