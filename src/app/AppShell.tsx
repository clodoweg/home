/**
 * AppShell — Frame of the signed-in app: waits for the cached data and the first Home Assistant
 * load, refreshes in the background when the app comes back to the foreground, and lays out the
 * screen with the bottom tab bar (phone) or the side menu (from 1280 px).
 */
import { useEffect } from 'react';
import { useIsRestoring, useQueryClient } from '@tanstack/react-query';

import { ProfileGuard } from '../components/ui/ProfileGuard';
import { useUserProfile } from '../context/UserContext';
import { useAlertNotifications } from '../hooks/useAlertNotifications';
import { useHAData } from '../hooks/useHAData';
import { usePetkitData } from '../hooks/usePetkitData';
import { queryKeys } from '../lib/query-keys';
import { ScreenOutlet } from './ScreenOutlet';
import { SideNav } from './SideNav';
import { TabBar } from './TabBar';
import { useAccess } from './useAccess';
import { useRoute } from './useRoute';
import type { Screen } from './routes';

/** Queries refreshed when the app comes back to the foreground, if shown and stale. */
const FOREGROUND_REFRESH = [
  queryKeys.ha.states,
  queryKeys.petkit.all,
  queryKeys.ha.scenes,
  queryKeys.ha.histories,
  queryKeys.ha.historyBatches,
  queryKeys.ha.forecasts,
  queryKeys.energy.all,
  queryKeys.history.all,
  queryKeys.alerts.list,
];

/** Tab highlighted for a screen: a room and the cat belong to home, history to energy. */
const TAB_OF: Partial<Record<Screen, Screen>> = {
  piece: 'maison',
  chat: 'maison',
  historique: 'energie',
};

/** Back in the foreground, the last known values stay on screen while they refresh. */
const useForegroundRefresh = () => {
  const queryClient = useQueryClient();
  useEffect(() => {
    const onVisibility = () => {
      if (document.visibilityState !== 'visible') return;
      for (const queryKey of FOREGROUND_REFRESH) {
        // Errors are logged and shown by the query layer; nothing to do here.
        void queryClient.refetchQueries({ queryKey, type: 'active', stale: true });
      }
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, [queryClient]);
};

/**
 * The signed-in app: loading gates, then the current screen and its navigation.
 *
 * @returns The app frame.
 */
export const AppShell = () => {
  const { profileError, refreshProfile, loading: profileLoading } = useUserProfile();
  const { data: haData, isLoading: haLoading } = useHAData();
  // Started here so that the cat's data is on its way before its screen opens.
  usePetkitData();
  const { unread: unreadAlerts } = useAlertNotifications();
  const isRestoring = useIsRestoring();
  const route = useRoute();
  const access = useAccess();
  useForegroundRefresh();

  if (profileLoading || profileError) {
    return (
      <ProfileGuard
        loading={profileLoading}
        error={profileError}
        onRetry={() => refreshProfile()}
      />
    );
  }

  // The persisted cache is read back asynchronously: painting before that would show empty
  // screens, then move everything when the data arrives.
  if (isRestoring) return <div className="min-h-screen bg-canvas" />;

  // Only Home Assistant gates the first paint: the Petkit cloud is often slower.
  if (haLoading && !haData) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-canvas">
        <div className="size-10 animate-spin rounded-full border-4 border-line border-t-accent" />
      </div>
    );
  }

  const shown = access.canOpen(route.screen) ? route : { screen: 'maison' as const };
  const tab = TAB_OF[shown.screen] ?? shown.screen;

  return (
    <div
      data-testid="app-shell"
      className="mx-auto flex min-h-screen w-full max-w-[1440px] gap-5 bg-canvas text-ink xl:p-6"
    >
      <SideNav
        tabs={access.tabs}
        current={shown.screen}
        canOpen={access.canOpen}
        unreadAlerts={unreadAlerts}
        className="hidden xl:flex"
      />
      <main className="min-w-0 flex-1 px-[18px] pt-5 pb-28 xl:px-0 xl:pt-0 xl:pb-6">
        <ScreenOutlet route={shown} visibleWidgets={access.visibleWidgets} />
      </main>
      <TabBar tabs={access.tabs} current={tab} className="xl:hidden" />
    </div>
  );
};
