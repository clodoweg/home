/** useAlarmControl tests — mode read from the alarm, changed optimistically through Home Assistant. */
import { act, renderHook, waitFor } from '@testing-library/react';
import { http, HttpResponse } from 'msw/http';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { groupHAStates, type HAData } from '../lib/ha-groups';
import { API_URL } from '../services/client';
import { makeHAState } from '../test/hooks/ha-fixtures';
import { server } from '../test/msw-server';
import { createQueryWrapper, createTestQueryClient } from '../test/query-wrapper';
import { useAlarmControl } from './useAlarmControl';

vi.mock('../context/UserContext', () => ({ useUserProfile: () => ({ token: 'jwt' }) }));

let calls: { service: string; entity_id: string }[] = [];

beforeEach(() => {
  calls = [];
  server.use(
    http.post(`${API_URL}/api/ha/call`, async ({ request }) => {
      calls.push((await request.json()) as { service: string; entity_id: string });
      return HttpResponse.json([]);
    }),
  );
});

const renderAlarm = (states = [makeHAState('alarm_control_panel.maison', 'disarmed')]) => {
  const client = createTestQueryClient();
  client.setQueryData<HAData>(['ha', 'states'], groupHAStates(states));
  return renderHook(() => useAlarmControl(), { wrapper: createQueryWrapper(client) });
};

describe('useAlarmControl', () => {
  it('reads the mode and switches to night at once', async () => {
    const { result } = renderAlarm();
    expect(result.current.mode).toBe('off');

    act(() => result.current.setMode('night'));

    await waitFor(() => expect(result.current.mode).toBe('night'));
    await waitFor(() => expect(calls).toHaveLength(1));
    expect(calls[0]).toMatchObject({
      service: 'alarm_arm_night',
      entity_id: 'alarm_control_panel.maison',
    });
  });

  it('does nothing without an alarm', () => {
    const { result } = renderAlarm([]);
    expect(result.current.alarm).toBeUndefined();
    act(() => result.current.setMode('away'));
    expect(calls).toHaveLength(0);
  });
});
