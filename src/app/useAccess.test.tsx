/** useAccess tests — the blocks, tabs and screens each group may open, by the back's rules. */
import { renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { groupHAStates, type HAData } from '../lib/ha-groups';
import { makeHAState } from '../test/hooks/ha-fixtures';
import { createQueryWrapper, createTestQueryClient } from '../test/query-wrapper';
import { useAccess } from './useAccess';

const user = vi.hoisted(() => ({
  token: 'jwt',
  isAdmin: false,
  canAccessHistory: false,
  canAccessCameras: false,
}));
const prefs = vi.hoisted(() => ({ hidden: [] as string[] }));

vi.mock('../context/UserContext', () => ({ useUserProfile: () => user }));
vi.mock('../context/WidgetPreferencesContext', () => ({
  useWidgetPreferences: () => ({ isWidgetHidden: (id: string) => prefs.hidden.includes(id) }),
}));

const WITH_ALARM_AND_WEATHER = [
  makeHAState('alarm_control_panel.maison', 'disarmed'),
  makeHAState('weather.maison', 'sunny'),
];

const renderAccess = (states = WITH_ALARM_AND_WEATHER) => {
  const client = createTestQueryClient();
  client.setQueryData<HAData>(['ha', 'states'], groupHAStates(states));
  return renderHook(() => useAccess(), { wrapper: createQueryWrapper(client) }).result.current;
};

beforeEach(() => {
  Object.assign(user, { isAdmin: false, canAccessHistory: false, canAccessCameras: false });
  prefs.hidden = [];
});

describe('useAccess', () => {
  it('opens everything to an admin', () => {
    Object.assign(user, { isAdmin: true, canAccessHistory: true, canAccessCameras: true });
    const access = renderAccess();
    expect(access.tabs).toEqual(['maison', 'securite', 'energie', 'appareils']);
    expect(
      ['electricity', 'arlo', 'alarm', 'weather'].every((id) => access.visibleWidgets.has(id)),
    ).toBe(true);
    expect(access.canOpen('historique')).toBe(true);
    expect(access.canOpen('alertes')).toBe(true);
  });

  it('gives a family account no energy, history, cameras nor alerts', () => {
    const access = renderAccess();
    expect(access.tabs).toEqual(['maison', 'securite', 'appareils']);
    expect(access.availableWidgets).not.toContain('electricity');
    expect(access.availableWidgets).not.toContain('arlo');
    for (const screen of ['energie', 'historique', 'alertes'] as const) {
      expect(access.canOpen(screen)).toBe(false);
    }
    expect(access.canOpen('chat')).toBe(true);
    expect(access.canOpen('reglages')).toBe(true);
  });

  it('leaves out what the user hid, and the tab it empties', () => {
    Object.assign(user, { canAccessHistory: true });
    prefs.hidden = ['electricity', 'gas', 'water', 'alarm', 'feeder', 'fountain'];
    const access = renderAccess();
    expect(access.availableWidgets).toContain('electricity');
    expect(access.visibleWidgets.has('electricity')).toBe(false);
    expect(access.tabs).not.toContain('energie');
    expect(access.tabs).not.toContain('securite');
    expect(access.canOpen('chat')).toBe(false);
    expect(access.canOpen('historique')).toBe(true);
  });

  it('drops the alarm and the weather when Home Assistant reports none', () => {
    const client = createTestQueryClient();
    const beforeLoad = renderHook(() => useAccess(), { wrapper: createQueryWrapper(client) });
    expect(beforeLoad.result.current.availableWidgets).not.toContain('alarm');
    const access = renderAccess([]);
    expect(access.availableWidgets).not.toContain('alarm');
    expect(access.availableWidgets).not.toContain('weather');
    expect(access.canOpen('securite')).toBe(false);
  });
});
