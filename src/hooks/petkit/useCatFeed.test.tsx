/** useCatFeed tests — devices found in the Petkit data, today's last meal, and the ration shown at once. */
import { act, renderHook, waitFor } from '@testing-library/react';
import { http, HttpResponse } from 'msw/http';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { PetKitData } from '../../services/api';
import { API_URL } from '../../services/client';
import { server } from '../../test/msw-server';
import { createQueryWrapper, createTestQueryClient } from '../../test/query-wrapper';
import { useCatFeed } from './useCatFeed';

vi.mock('../../context/UserContext', () => ({ useUserProfile: () => ({ token: 'jwt' }) }));

const NOW = new Date('2026-12-17T21:30:00+01:00');
const at = (iso: string) => Math.floor(new Date(iso).getTime() / 1000);
const DATA = {
  devices: [
    { id: 1, deviceType: 'D4sh', name: 'Distributeur' },
    { id: 2, deviceType: 'CTW3', name: 'Fontaine' },
  ],
  records: [
    {
      id: 'a',
      deviceId: 1,
      type: 4,
      time: at('2026-12-17T18:00:00+01:00'),
      amount1: 1,
      amount2: 1,
    },
    {
      id: 'b',
      deviceId: 1,
      type: 4,
      time: at('2026-12-16T18:00:00+01:00'),
      amount1: 1,
      amount2: 1,
    },
  ],
} as unknown as PetKitData;

beforeEach(() => {
  vi.useFakeTimers({ shouldAdvanceTime: true, now: NOW });
  server.use(
    http.get(`${API_URL}/api/petkit`, () => HttpResponse.json(DATA)),
    http.post(`${API_URL}/api/petkit/feed`, () => HttpResponse.json({ ok: true })),
  );
});

afterEach(() => {
  vi.useRealTimers();
});

const renderFeed = () => {
  const client = createTestQueryClient();
  client.setQueryData(['petkit', 'data'], DATA);
  return renderHook(() => useCatFeed(), { wrapper: createQueryWrapper(client) });
};

describe('useCatFeed', () => {
  it("finds the feeder and the fountain and today's last meal", () => {
    const { result } = renderFeed();
    expect(result.current.feeder?.id).toBe(1);
    expect(result.current.fountain?.id).toBe(2);
    expect(result.current.lastMeal).toBe(at('2026-12-17T18:00:00+01:00') * 1000);
    expect(result.current.loading).toBe(false);
    expect(result.current.justFed).toBe(false);
  });

  it('shows a ration as the last meal at once', async () => {
    const { result } = renderFeed();
    await act(() => result.current.handleFeed());
    await waitFor(() => expect(result.current.justFed).toBe(true));
    expect(result.current.lastMeal).toBeGreaterThan(at('2026-12-17T21:00:00+01:00') * 1000);
  });
});
