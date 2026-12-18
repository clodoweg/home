/** useRoomLights tests — rooms as gauges, hidden rooms left out of the list and of « all off », level sent as 0-255. */
import { act, renderHook, waitFor } from '@testing-library/react';
import { http, HttpResponse } from 'msw/http';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { groupHAStates, type HAData } from '../lib/ha-groups';
import { API_URL } from '../services/client';
import { makeHAState } from '../test/hooks/ha-fixtures';
import { server } from '../test/msw-server';
import { createQueryWrapper, createTestQueryClient } from '../test/query-wrapper';
import { useRoomLights } from './useRoomLights';

vi.mock('../context/UserContext', () => ({ useUserProfile: () => ({ token: 'jwt' }) }));

const hidden = vi.hoisted(() => ({ rooms: [] as string[] }));
vi.mock('../context/WidgetPreferencesContext', () => ({
  useWidgetPreferences: () => ({
    isRoomHidden: (room: string) => hidden.rooms.includes(room),
    roomOrder: [],
    floorOrder: [],
  }),
}));

const LIGHTS = [
  makeHAState('light.salon', 'on', { brightness: 178.5, supported_color_modes: ['brightness'] }),
  makeHAState('light.cuisine', 'on', { brightness: 255, supported_color_modes: ['brightness'] }),
  makeHAState('light.chambre', 'off', { supported_color_modes: ['brightness'] }),
];
const METADATA = {
  'light.salon': { area: 'Salon', model: 'Hue' },
  'light.cuisine': { area: 'Cuisine', model: 'Hue' },
  'light.chambre': { area: 'Chambre', model: 'Hue' },
};

interface CallBody {
  service: string;
  entity_id: string | string[];
  service_data?: Record<string, unknown>;
}
let calls: CallBody[] = [];

beforeEach(() => {
  hidden.rooms = [];
  calls = [];
  vi.useFakeTimers({ shouldAdvanceTime: true });
  server.use(
    http.get(`${API_URL}/api/ha/scenes`, () => HttpResponse.json({})),
    http.post(`${API_URL}/api/ha/call`, async ({ request }) => {
      calls.push((await request.json()) as CallBody);
      return HttpResponse.json([]);
    }),
  );
});

afterEach(() => {
  vi.useRealTimers();
});

const renderRooms = async () => {
  const client = createTestQueryClient();
  client.setQueryData<HAData>(['ha', 'states'], groupHAStates(LIGHTS));
  client.setQueryData(['ha', 'metadata'], METADATA);
  const view = renderHook(() => useRoomLights(), { wrapper: createQueryWrapper(client) });
  await waitFor(() => expect(client.getQueryData(['ha', 'scenes'])).toBeDefined());
  return view;
};

const flush = async (expected: number) => {
  await act(() => vi.advanceTimersByTimeAsync(60));
  await waitFor(() => expect(calls).toHaveLength(expected));
};

describe('useRoomLights', () => {
  it('lists the rooms with their level and slug', async () => {
    const { result } = await renderRooms();
    const salon = result.current.rooms.find((room) => room.name === 'Salon');
    expect(salon).toMatchObject({ slug: 'salon', on: true, level: 70, dimmable: true });
    expect(result.current.rooms.find((room) => room.name === 'Chambre')?.on).toBe(false);
  });

  it('switches a room off, and on', async () => {
    const { result } = await renderRooms();
    act(() => result.current.toggleRoom(result.current.rooms.find((r) => r.name === 'Salon')!));
    await flush(1);
    expect(calls[0]).toMatchObject({ service: 'turn_off', entity_id: 'light.salon' });
  });

  it('sends a level as brightness 0-255, and 0 as off', async () => {
    const { result } = await renderRooms();
    const chambre = result.current.rooms.find((r) => r.name === 'Chambre')!;
    act(() => result.current.setRoomLevel(chambre, 40));
    await flush(1);
    expect(calls[0]).toMatchObject({ service: 'turn_on', entity_id: 'light.chambre' });
    expect(calls[0].service_data).toEqual({ brightness: 102 });

    act(() =>
      result.current.setRoomLevel(
        result.current.rooms.find((r) => r.name === 'Cuisine')!,
        0,
      ),
    );
    await flush(2);
    expect(calls[1]).toMatchObject({ service: 'turn_off', entity_id: 'light.cuisine' });
  });

  it('switches everything off but the hidden rooms', async () => {
    hidden.rooms = ['Cuisine'];
    const { result } = await renderRooms();
    expect(result.current.rooms.map((room) => room.name)).not.toContain('Cuisine');
    act(() => result.current.allOff());
    await flush(1);
    expect(calls[0]).toMatchObject({ service: 'turn_off', entity_id: 'light.salon' });
  });

  it('switches an off room on', async () => {
    const { result } = await renderRooms();
    act(() => result.current.toggleRoom(result.current.rooms.find((r) => r.name === 'Chambre')!));
    await flush(1);
    expect(calls[0]).toMatchObject({ service: 'turn_on', entity_id: 'light.chambre' });
  });

  it('has no room before Home Assistant answers', () => {
    server.use(
      http.get(`${API_URL}/api/ha/states`, () => new Promise<never>(() => {})),
      http.get(`${API_URL}/api/ha/metadata`, () => new Promise<never>(() => {})),
    );
    const client = createTestQueryClient();
    const { result } = renderHook(() => useRoomLights(), { wrapper: createQueryWrapper(client) });
    expect(result.current.rooms).toEqual([]);
  });
});
