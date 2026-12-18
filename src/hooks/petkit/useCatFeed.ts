/** useCatFeed — The cat's feeder and fountain from Petkit, the last meal of today and the one-tap ration. */
import { useMemo } from 'react';
import { startOfDay } from 'date-fns';

import { useUserProfile } from '../../context/UserContext';
import { useNow } from '../useNow';
import { usePetkitData } from '../usePetkitData';
import { findPetkitDevice, isFeedEvent, mergeRecords, rationsPerDay } from './feeder-records';
import { useOptimisticFeed } from './useOptimisticFeed';

/**
 * Feeder and fountain, today's last meal (the optimistic one included) and the ration action,
 * which shows the meal at once and rolls back with a toast on failure.
 *
 * @returns Petkit data, its loading state, devices, today's meals, the last 7 days and the feed action.
 */
export function useCatFeed() {
  const { token } = useUserProfile();
  const { data, isLoading } = usePetkitData();
  const petkit = data ?? null;
  const feeder = useMemo(() => findPetkitDevice(petkit?.devices, ['d4', 'feeder']), [petkit]);
  const fountain = useMemo(() => findPetkitDevice(petkit?.devices, ['ctw', 'fountain']), [petkit]);
  const { pendingFeedings, isFeeding, handleFeed } = useOptimisticFeed({
    device: feeder,
    token,
    data: petkit,
  });
  const now = useNow();
  const todayStart = startOfDay(now).getTime();
  const feedEvents = useMemo(
    () => mergeRecords(pendingFeedings, petkit?.records ?? []).filter(isFeedEvent),
    [pendingFeedings, petkit?.records],
  );
  const todayMeals = useMemo(
    () =>
      feedEvents
        // Petkit lists today's scheduled meals ahead of time; a ration just asked for is past
        // even when the clock of `useNow` lags behind it.
        .filter((record) => record.time * 1000 <= now || pendingFeedings.includes(record))
        .map((record) => record.time * 1000)
        .filter((time) => time >= todayStart)
        .sort((a, b) => a - b),
    [feedEvents, pendingFeedings, todayStart, now],
  );
  const lastWeek = useMemo(() => rationsPerDay(feedEvents, now, 7), [feedEvents, now]);

  return {
    petkit,
    /** No answer from Petkit yet: show the shape of the content. */
    loading: isLoading && !petkit,
    feeder,
    fountain,
    pendingFeedings,
    /** A ration was just asked for and is not yet in Petkit's records. */
    justFed: pendingFeedings.length > 0,
    isFeeding,
    handleFeed,
    /** Last meal of today (ms), or null. */
    lastMeal: todayMeals.at(-1) ?? null,
    /** Today's meals already served (ms), oldest first. */
    todayMeals,
    /** Portions served on each of the last 7 days, today last. */
    lastWeek,
    /** Whether Petkit sends meal records at all (they need the history right). */
    hasRecords: feedEvents.length > 0,
  };
}
