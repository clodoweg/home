/** useCameras — The Arlo cameras and the « Prendre une photo » action, which never runs on its own. */
import { useCallback, useMemo, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';

import { isArloEntity } from '../constants/entities';
import { useUserProfile } from '../context/UserContext';
import { notifyActionFailure } from '../lib/action-feedback';
import { listArloCameras, type ArloCamera } from '../lib/arlo';
import { queryKeys } from '../lib/query-keys';
import { triggerArloSnapshot } from '../services/api';
import { useHAData } from './useHAData';

/** Arlo needs a few seconds to put the new picture in Home Assistant: read the states twice. */
const REFRESH_DELAYS_MS = [2500, 5500];

/**
 * Cameras with their sensors, the ids of those taking a photo, and the action that takes one.
 *
 * @param enabled - Whether the user may see the cameras (`cameras` right).
 * @returns Cameras (empty without the right), cameras taking a photo, and `takePhoto`.
 */
export function useCameras(enabled: boolean) {
  const { token } = useUserProfile();
  const { data } = useHAData();
  const queryClient = useQueryClient();
  const [taking, setTaking] = useState<ReadonlySet<string>>(() => new Set());
  const all = data?.all;
  const cameras = useMemo(
    () => (enabled && all ? listArloCameras(all.filter((e) => isArloEntity(e.entity_id))) : []),
    [all, enabled],
  );

  const takePhoto = useCallback(
    async (camera: ArloCamera) => {
      const entityId = camera.cameraEntity?.entity_id;
      if (!entityId || !token) return;
      setTaking((ids) => new Set(ids).add(camera.id));
      try {
        await triggerArloSnapshot(token, entityId);
        for (const delay of REFRESH_DELAYS_MS) {
          setTimeout(
            () => void queryClient.invalidateQueries({ queryKey: queryKeys.ha.states }),
            delay,
          );
        }
      } catch (error) {
        notifyActionFailure(error, `la caméra ${camera.name}`);
      } finally {
        setTaking((ids) => {
          const next = new Set(ids);
          next.delete(camera.id);
          return next;
        });
      }
    },
    [token, queryClient],
  );

  return { cameras, taking, takePhoto };
}
