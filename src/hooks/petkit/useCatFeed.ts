/** useCatFeed — The cat's feeder and fountain from Petkit, the last meal of today and the one-tap ration. */
import { useMemo } from 'react';
import { startOfDay } from 'date-fns';

import { useUserProfile } from '../../context/UserContext';
import { useNow } from '../useNow';
import { usePetkitData } from '../usePetkitData';
import { findPetkitDevice, isFeedEvent, mergeRecords } from './feeder-records';
import { useOptimisticFeed } from './useOptimisticFeed';

/**
 * Feeder and fountain, today's last meal (the optimistic one included) and the ration action,
 * which shows the meal at once and rolls back with a toast on failure.
 *
 * @returns Petkit data, its loading state, devices, last meal (ms) and the feed action.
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
  const todayStart = startOfDay(useNow()).getTime();
  const lastMeal = useMemo(() => {
    const meals = mergeRecords(pendingFeedings, petkit?.records ?? [])
      .filter(isFeedEvent)
      .filter((record) => record.time * 1000 >= todayStart);
    return meals.length > 0 ? Math.max(...meals.map((record) => record.time)) * 1000 : null;
  }, [pendingFeedings, petkit?.records, todayStart]);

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
    lastMeal,
  };
}
