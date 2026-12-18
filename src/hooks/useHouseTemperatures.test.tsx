/** useHouseTemperatures tests — indoor and outdoor sensors, the living room, hidden sensors left out. */
import { renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { groupHAStates, type HAData } from '../lib/ha-groups';
import { makeHAState } from '../test/hooks/ha-fixtures';
import { createQueryWrapper, createTestQueryClient } from '../test/query-wrapper';
import { useHouseTemperatures } from './useHouseTemperatures';

vi.mock('../context/UserContext', () => ({ useUserProfile: () => ({ token: 'jwt' }) }));

const hidden = vi.hoisted(() => ({ sensors: [] as string[] }));
vi.mock('../context/WidgetPreferencesContext', () => ({
  useWidgetPreferences: () => ({
    isSensorHidden: (id: string) => hidden.sensors.includes(id),
    isRoomHidden: () => false,
    roomOrder: [],
    floorOrder: [],
  }),
}));

const temp = (id: string, value: string) =>
  makeHAState(id, value, { device_class: 'temperature', friendly_name: id });

const render = () => {
  const client = createTestQueryClient();
  client.setQueryData<HAData>(
    ['ha', 'states'],
    groupHAStates([
      temp('sensor.bureau', '19.8'),
      temp('sensor.salon', '20.4'),
      temp('sensor.jardin', '4.1'),
      temp('sensor.cave', 'unavailable'),
    ]),
  );
  client.setQueryData(['ha', 'metadata'], {
    'sensor.bureau': { area: 'Bureau', floor: 'Étage', model: 'A' },
    'sensor.salon': { area: 'Salon', floor: 'Rez-de-chaussée', model: 'B' },
    'sensor.jardin': { area: 'Jardin', floor: 'Extérieur', model: 'C' },
    'sensor.cave': { area: 'Cave', floor: 'Cave', model: 'D' },
  });
  return renderHook(() => useHouseTemperatures(), { wrapper: createQueryWrapper(client) });
};

describe('useHouseTemperatures', () => {
  it('splits indoor and outdoor sensors and finds the living room', () => {
    const { result } = render();
    expect(result.current.indoor.map((row) => row.area).sort()).toEqual(['Bureau', 'Salon']);
    expect(result.current.outdoor?.temp).toBe(4.1);
    expect(result.current.living?.area).toBe('Salon');
  });

  it('falls back to the first indoor sensor without a living room', () => {
    hidden.sensors = ['sensor.salon'];
    const { result } = render();
    expect(result.current.living?.area).toBe('Bureau');
    hidden.sensors = [];
  });

  it('has nothing to show before Home Assistant answers', () => {
    const client = createTestQueryClient();
    client.setQueryData(['ha', 'metadata'], {});
    client.setQueryDefaults(['ha', 'states'], { queryFn: () => new Promise<never>(() => {}) });
    const { result } = renderHook(() => useHouseTemperatures(), {
      wrapper: createQueryWrapper(client),
    });
    expect(result.current).toEqual({ indoor: [], outdoor: null, living: null });
  });
});
