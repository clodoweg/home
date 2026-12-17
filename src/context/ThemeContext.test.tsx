/** ThemeContext tests — preference (light, dark, auto) read from the device, synced from the profile, applied to <html>, saved to the back and rolled back when the save fails; auto follows the system. */
import { act, renderHook } from '@testing-library/react';
import { http, HttpResponse } from 'msw/http';
import React from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { API_URL } from '../services/client';
import { server } from '../test/msw-server';
import { ThemeProvider, useTheme } from './ThemeContext';

const user = vi.hoisted(() => ({
  profile: null as { theme?: string } | null,
  token: 'jwt' as string | null,
}));

vi.mock('./UserContext', () => ({
  useUserProfile: () => user,
}));

const notifySaveFailure = vi.hoisted(() => vi.fn());
vi.mock('../lib/action-feedback', () => ({ notifySaveFailure }));

const THEME_KEY = 'app-theme-preference';

const wrapper = ({ children }: { children: React.ReactNode }) => (
  <ThemeProvider>{children}</ThemeProvider>
);

/** Records every theme saved to the back. */
const mockSave = (status = 200) => {
  const saved: unknown[] = [];
  server.use(
    http.post(`${API_URL}/api/user/preferences`, async ({ request }) => {
      saved.push(await request.json());
      return status === 200
        ? HttpResponse.json({ ok: true })
        : HttpResponse.json({ error: 'nope' }, { status });
    }),
  );
  return saved;
};

const htmlClasses = () => Array.from(document.documentElement.classList);

/** Stubs the system colour scheme; returns a function that flips it and fires `change`. */
const stubSystemScheme = (initiallyDark: boolean) => {
  let dark = initiallyDark;
  const listeners = new Set<(event: { matches: boolean }) => void>();
  window.matchMedia = vi.fn().mockImplementation(() => ({
    get matches() {
      return dark;
    },
    addEventListener: (_: string, listener: (event: { matches: boolean }) => void) =>
      listeners.add(listener),
    removeEventListener: (_: string, listener: (event: { matches: boolean }) => void) =>
      listeners.delete(listener),
  })) as unknown as typeof window.matchMedia;
  return (nextDark: boolean) => {
    dark = nextDark;
    listeners.forEach((listener) => listener({ matches: nextDark }));
  };
};

beforeEach(() => {
  stubSystemScheme(true);
  notifySaveFailure.mockClear();
  user.profile = null;
  user.token = 'jwt';
  document.documentElement.className = '';
  vi.spyOn(console, 'error').mockImplementation(() => {});
  vi.spyOn(console, 'log').mockImplementation(() => {});
});

describe('ThemeProvider', () => {
  it('follows the system by default, and its switch, as auto', () => {
    const flip = stubSystemScheme(false);
    const { result } = renderHook(() => useTheme(), { wrapper });
    expect(result.current.preference).toBe('auto');
    expect(result.current.theme).toBe('light');
    expect(htmlClasses()).toEqual(['light']);

    act(() => flip(true));

    expect(result.current.theme).toBe('dark');
    expect(htmlClasses()).toEqual(['dark']);
  });

  it('reads back a stored preference', () => {
    localStorage.setItem(THEME_KEY, 'auto');
    stubSystemScheme(false);
    const { result } = renderHook(() => useTheme(), { wrapper });
    expect(result.current.preference).toBe('auto');
    expect(result.current.theme).toBe('light');
  });

  it('keeps an older light or dark choice', () => {
    localStorage.setItem(THEME_KEY, 'light');
    const { result } = renderHook(() => useTheme(), { wrapper });
    expect(result.current.preference).toBe('light');
    expect(result.current.theme).toBe('light');
    expect(htmlClasses()).toEqual(['light']);
  });

  it('treats an unknown stored value and an unreadable storage as auto', () => {
    localStorage.setItem(THEME_KEY, 'sepia');
    const unknown = renderHook(() => useTheme(), { wrapper });
    expect(unknown.result.current.preference).toBe('auto');
    unknown.unmount();

    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('blocked');
    });
    const blocked = renderHook(() => useTheme(), { wrapper });
    expect(blocked.result.current.preference).toBe('auto');
    expect(blocked.result.current.theme).toBe('dark');
  });

  it('follows the profile preference once, then lets the user change it', async () => {
    const saved = mockSave();
    user.profile = { theme: 'light' };
    const { result, rerender } = renderHook(() => useTheme(), { wrapper });

    expect(result.current.theme).toBe('light');
    expect(localStorage.getItem(THEME_KEY)).toBe('light');

    await act(() => result.current.setPreference('dark'));
    // Profile reloaded (e.g. sign-in refresh): the already-synced preference is not re-applied.
    user.profile = null;
    rerender();
    user.profile = { theme: 'light' };
    rerender();

    expect(result.current.theme).toBe('dark');
    expect(saved).toEqual([{ theme: 'dark' }]);
  });

  it('accepts auto from the profile and ignores an invalid one', () => {
    user.profile = { theme: 'auto' };
    localStorage.setItem(THEME_KEY, 'light');
    const { result } = renderHook(() => useTheme(), { wrapper });
    expect(result.current.preference).toBe('auto');
    expect(result.current.theme).toBe('dark');

    user.profile = { theme: 'blue' };
    localStorage.setItem(THEME_KEY, 'light');
    const invalid = renderHook(() => useTheme(), { wrapper });
    expect(invalid.result.current.preference).toBe('light');
  });

  it('applies the profile preference even when the device storage throws', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('quota');
    });
    user.profile = { theme: 'light' };
    const { result } = renderHook(() => useTheme(), { wrapper });
    expect(result.current.theme).toBe('light');
  });

  it('stores and saves a new preference', async () => {
    const saved = mockSave();
    const { result } = renderHook(() => useTheme(), { wrapper });

    await act(() => result.current.setPreference('light'));
    expect(result.current.theme).toBe('light');
    expect(htmlClasses()).toEqual(['light']);
    expect(localStorage.getItem(THEME_KEY)).toBe('light');

    await act(() => result.current.setPreference('auto'));
    expect(result.current.theme).toBe('dark');
    expect(saved).toEqual([{ theme: 'light' }, { theme: 'auto' }]);
  });

  it('does nothing when the preference is already active', async () => {
    const saved = mockSave();
    const { result } = renderHook(() => useTheme(), { wrapper });

    await act(() => result.current.setPreference('auto'));

    expect(saved).toEqual([]);
  });

  it('only stores the preference locally without a token', async () => {
    user.token = null;
    const saved = mockSave();
    const { result } = renderHook(() => useTheme(), { wrapper });

    await act(() => result.current.setPreference('light'));

    expect(saved).toEqual([]);
    expect(localStorage.getItem(THEME_KEY)).toBe('light');
  });

  it('goes back to the previous preference and says so when the back refuses it', async () => {
    mockSave(500);
    localStorage.setItem(THEME_KEY, 'dark');
    const { result } = renderHook(() => useTheme(), { wrapper });

    await act(() => result.current.setPreference('light'));

    expect(result.current.preference).toBe('dark');
    expect(htmlClasses()).toEqual(['dark']);
    expect(localStorage.getItem(THEME_KEY)).toBe('dark');
    expect(notifySaveFailure).toHaveBeenCalledWith(expect.any(Error), 'le thème');
    expect(console.error).toHaveBeenCalledWith(
      expect.any(String),
      'Failed to save theme preference',
      expect.any(Error),
    );
  });
});

describe('useTheme', () => {
  it('throws outside of a ThemeProvider', () => {
    expect(() => renderHook(() => useTheme())).toThrow(
      'useTheme must be used within a ThemeProvider',
    );
  });
});
