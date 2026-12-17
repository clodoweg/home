/**
 * ThemeContext — Theme preference (light, dark or auto) stored on the device and in the profile;
 * `auto` follows the system and its changes. Applies the resolved theme class to `<html>`.
 */
import React, {
  createContext,
  useCallback,
  use,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { useUserProfile } from './UserContext';
import { updatePreferences } from '../services/api';
import { logger } from '../lib/logger';
import { notifySaveFailure } from '../lib/action-feedback';

type Theme = 'light' | 'dark';

/** What the user chose: a fixed theme, or `auto` to follow the system. */
export type ThemePreference = Theme | 'auto';

interface ThemeContextType {
  preference: ThemePreference;
  /** The theme actually applied. */
  theme: Theme;
  setPreference: (preference: ThemePreference) => Promise<void>;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

const THEME_STORAGE_KEY = 'app-theme-preference';
const DARK_QUERY = '(prefers-color-scheme: dark)';

const isPreference = (value: unknown): value is ThemePreference =>
  value === 'light' || value === 'dark' || value === 'auto';

const readStoredPreference = (): ThemePreference => {
  try {
    const stored = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (isPreference(stored)) return stored;
  } catch {
    // Unreadable storage: follow the system.
  }
  return 'auto';
};

const storePreference = (preference: ThemePreference) => {
  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, preference);
  } catch {
    // Private browsing: the theme still applies, it is just not remembered on this device.
  }
};

const systemPrefersDark = () => window.matchMedia?.(DARK_QUERY).matches ?? true;

/** Follows the system colour scheme while mounted. */
const useSystemTheme = (): Theme => {
  const [dark, setDark] = useState(systemPrefersDark);
  useEffect(() => {
    const query = window.matchMedia?.(DARK_QUERY);
    if (!query) return;
    const onChange = (event: { matches: boolean }) => setDark(event.matches);
    query.addEventListener('change', onChange);
    return () => query.removeEventListener('change', onChange);
  }, []);
  return dark ? 'dark' : 'light';
};

/**
 * Manages the theme preference, persists it on the device and in the user profile (rolled back
 * with a toast when the back refuses it), and applies the resolved theme class to `<html>`.
 *
 * @param children - React subtree that needs theme access.
 */
export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { profile, token } = useUserProfile();
  // Read before the first render: avoids a flash of the wrong theme.
  const [chosenPreference, setChosenPreference] = useState<ThemePreference>(readStoredPreference);
  const preference = chosenPreference;
  const systemTheme = useSystemTheme();
  const theme: Theme = preference === 'auto' ? systemTheme : preference;
  // Read when saving: a token refresh must not change the context value.
  const tokenRef = useRef(token);
  useEffect(() => {
    tokenRef.current = token;
  });
  const lastSyncedProfileThemeRef = useRef<string | null>(null);

  // Class on <html> so Tailwind dark: variants work globally; set before the first paint.
  useLayoutEffect(() => {
    const root = document.documentElement;
    root.classList.remove('light', 'dark');
    root.classList.add(theme);
  }, [theme]);

  useEffect(() => {
    if (!isPreference(profile?.theme)) return;
    if (profile.theme === lastSyncedProfileThemeRef.current) return;
    lastSyncedProfileThemeRef.current = profile.theme;
    setChosenPreference(profile.theme);
    storePreference(profile.theme);
  }, [profile?.theme]);

  const setPreference = useCallback(
    async (next: ThemePreference) => {
      if (next === preference) return;
      const previous = preference;
      setChosenPreference(next);
      storePreference(next);
      const activeToken = tokenRef.current;
      if (!activeToken) return;
      try {
        await updatePreferences(activeToken, { theme: next });
      } catch (error) {
        // The account keeps the previous preference and would bring it back at the next load.
        logger.error('Failed to save theme preference', error);
        setChosenPreference(previous);
        storePreference(previous);
        notifySaveFailure(error, 'le thème');
      }
    },
    [preference],
  );

  const value = useMemo(
    () => ({ preference, theme, setPreference }),
    [preference, theme, setPreference],
  );

  return <ThemeContext value={value}>{children}</ThemeContext>;
};

/**
 * Returns the theme preference, the applied theme and the preference setter.
 * Must be used within ThemeProvider.
 *
 * @returns The theme context.
 */
export const useTheme = () => {
  const context = use(ThemeContext);
  if (context === undefined) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
};
