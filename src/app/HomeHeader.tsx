/** HomeHeader — Top row of the home screen: date and freshness of the data, the alerts bell (admins) and the settings avatar. */
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';
import { Bell } from 'lucide-react';

import { useUserProfile } from '../context/UserContext';
import { useAlertNotifications } from '../hooks/useAlertNotifications';
import { useHAData } from '../hooks/useHAData';
import { useNow } from '../hooks/useNow';
import { routeHref } from './routes';

/**
 * Date and time of the last data from Home Assistant (« hors ligne » when the last refresh
 * failed), then the bell and the avatar.
 *
 * @returns The header row.
 */
export const HomeHeader = () => {
  const now = useNow();
  const { user, isAdmin } = useUserProfile();
  const { unread } = useAlertNotifications();
  const { dataUpdatedAt, error, isFetching } = useHAData();
  const weekday = format(now, 'EEEE d MMMM', { locale: fr });
  const day = weekday.charAt(0).toUpperCase() + weekday.slice(1);
  const updated = dataUpdatedAt ? format(dataUpdatedAt, 'HH:mm') : null;
  const initial = user?.firstName?.trim().charAt(0).toUpperCase() || '·';

  return (
    <div className="flex items-center justify-between gap-3">
      <p data-testid="home-date" aria-busy={isFetching} className="text-sm text-muted">
        {day}
        {updated && `, ${updated}`}
        {error && <span className="text-danger">, hors ligne</span>}
      </p>
      <div className="flex gap-1">
        {isAdmin && (
          <a
            href={routeHref({ screen: 'alertes' })}
            data-testid="home-bell"
            aria-label={unread > 0 ? `Alertes, ${unread} non lues` : 'Alertes'}
            className="relative flex size-11 items-center justify-center rounded-full bg-surface text-ink"
          >
            <Bell size={20} aria-hidden="true" />
            {unread > 0 && (
              <span className="absolute top-[9px] right-[10px] size-2 rounded-full bg-danger" />
            )}
          </a>
        )}
        <a
          href={routeHref({ screen: 'reglages' })}
          data-testid="home-settings"
          aria-label="Réglages"
          className="flex size-11 items-center justify-center rounded-full bg-ink font-bold text-surface no-underline"
        >
          {initial}
        </a>
      </div>
    </div>
  );
};
