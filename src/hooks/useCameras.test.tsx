/** useCameras tests — cameras behind the right, and a photo only when asked for. */
import { act, renderHook, waitFor } from '@testing-library/react';
import { http, HttpResponse } from 'msw/http';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { groupHAStates, type HAData } from '../lib/ha-groups';
import { API_URL } from '../services/client';
import { makeHAState } from '../test/hooks/ha-fixtures';
import { server } from '../test/msw-server';
import { createQueryWrapper, createTestQueryClient } from '../test/query-wrapper';
import { useCameras } from './useCameras';

vi.mock('../context/UserContext', () => ({ useUserProfile: () => ({ token: 'jwt' }) }));
const notify = vi.hoisted(() => vi.fn());
vi.mock('../lib/action-feedback', () => ({ notifyActionFailure: notify }));

let snapshots: string[] = [];
let failSnapshot = false;

beforeEach(() => {
  snapshots = [];
  failSnapshot = false;
  notify.mockClear();
  server.use(
    http.post(`${API_URL}/api/arlo/snapshot/:entityId`, ({ params }) => {
      snapshots.push(String(params.entityId));
      return failSnapshot
        ? HttpResponse.json({ error: 'offline' }, { status: 502 })
        : HttpResponse.json({});
    }),
  );
});

const renderCameras = (enabled: boolean) => {
  const client = createTestQueryClient();
  client.setQueryData<HAData>(
    ['ha', 'states'],
    groupHAStates([
      makeHAState('camera.aarlo_jardin', 'idle', { friendly_name: 'Jardin' }),
      makeHAState('binary_sensor.aarlo_motion_jardin', 'off'),
    ]),
  );
  return renderHook(() => useCameras(enabled), { wrapper: createQueryWrapper(client) });
};

describe('useCameras', () => {
  it('lists nothing without the cameras right, and takes no photo by itself', () => {
    const { result } = renderCameras(false);
    expect(result.current.cameras).toEqual([]);
    expect(snapshots).toEqual([]);
  });

  it('takes a photo when asked', async () => {
    const { result } = renderCameras(true);
    expect(result.current.cameras.map((camera) => camera.name)).toEqual(['Jardin']);
    expect(snapshots).toEqual([]);

    await act(() => result.current.takePhoto(result.current.cameras[0]));

    expect(snapshots).toEqual(['camera.aarlo_jardin']);
    expect(result.current.taking.size).toBe(0);
  });

  it('explains a failed photo', async () => {
    failSnapshot = true;
    const { result } = renderCameras(true);
    await act(() => result.current.takePhoto(result.current.cameras[0]));
    await waitFor(() => expect(notify).toHaveBeenCalledTimes(1));
    expect(result.current.taking.size).toBe(0);
  });
});
