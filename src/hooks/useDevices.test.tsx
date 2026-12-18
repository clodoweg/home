/** useDevices tests — spa setpoint held while the spa catches up, plug switched at once. */
import { act, renderHook, waitFor } from '@testing-library/react';
import { http, HttpResponse } from 'msw/http';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { groupHAStates, type HAData } from '../lib/ha-groups';
import { API_URL } from '../services/client';
import { makeHAState } from '../test/hooks/ha-fixtures';
import { server } from '../test/msw-server';
import { createQueryWrapper, createTestQueryClient } from '../test/query-wrapper';
import { useDevices } from './useDevices';

vi.mock('../context/UserContext', () => ({ useUserProfile: () => ({ token: 'jwt' }) }));

let calls: Record<string, unknown>[] = [];

beforeEach(() => {
  calls = [];
  server.use(
    http.post(`${API_URL}/api/ha/call`, async ({ request }) => {
      calls.push((await request.json()) as Record<string, unknown>);
      return HttpResponse.json([]);
    }),
    http.get(`${API_URL}/api/ha/metadata`, () => HttpResponse.json({})),
  );
});

const renderDevices = () => {
  const client = createTestQueryClient();
  client.setQueryData<HAData>(
    ['ha', 'states'],
    groupHAStates([
      makeHAState('climate.spa_thermostat', 'heat', { current_temperature: 37, temperature: 37.5 }),
      makeHAState('switch.prise_pc', 'on'),
    ]),
  );
  return renderHook(() => useDevices(), { wrapper: createQueryWrapper(client) });
};

describe('useDevices', () => {
  it('sets the spa setpoint and shows it at once', async () => {
    const { result } = renderDevices();
    expect(result.current.spa?.target).toBe(37.5);

    act(() => result.current.setSpaTarget(38));

    expect(result.current.spa?.target).toBe(38);
    await waitFor(() => expect(calls).toHaveLength(1));
    expect(calls[0]).toMatchObject({
      service: 'set_temperature',
      service_data: { temperature: 38 },
    });
  });

  it('switches a plug off at once', async () => {
    const { result } = renderDevices();
    const pc = result.current.plugs?.find((plug) => plug.id === 'pc');
    expect(pc?.on).toBe(true);

    act(() => result.current.togglePlug(pc!));

    await waitFor(() => expect(result.current.plugs?.find((p) => p.id === 'pc')?.on).toBe(false));
    expect(calls[0]).toMatchObject({
      domain: 'switch',
      service: 'turn_off',
      entity_id: 'switch.prise_pc',
    });
  });

  it('reports no device the house does not have', () => {
    const client = createTestQueryClient();
    client.setQueryData<HAData>(['ha', 'states'], groupHAStates([]));
    const { result } = renderHook(() => useDevices(), { wrapper: createQueryWrapper(client) });
    expect(result.current).toMatchObject({ spa: null, washer: null, printer: null });
    act(() => result.current.setSpaTarget(38));
    expect(calls).toHaveLength(0);
  });

  it('switches an off plug on', async () => {
    const client = createTestQueryClient();
    client.setQueryData<HAData>(
      ['ha', 'states'],
      groupHAStates([makeHAState('switch.prise_pc', 'off')]),
    );
    const { result } = renderHook(() => useDevices(), { wrapper: createQueryWrapper(client) });
    act(() => result.current.togglePlug(result.current.plugs!.find((p) => p.id === 'pc')!));
    await waitFor(() => expect(calls).toHaveLength(1));
    expect(calls[0]).toMatchObject({ service: 'turn_on', entity_id: 'switch.prise_pc' });
  });

  it('has no device before Home Assistant answers', () => {
    server.use(http.get(`${API_URL}/api/ha/states`, () => new Promise<never>(() => {})));
    const client = createTestQueryClient();
    const { result } = renderHook(() => useDevices(), { wrapper: createQueryWrapper(client) });
    expect(result.current).toMatchObject({ spa: null, washer: null, printer: null });
  });
});
