/** SideNav — Side menu of the wide layout (from 1280 px): tabs, then history, alerts and settings. */
import { routeHref, TABS, type Screen } from './routes';
import { cn } from '../lib/utils';

interface SideNavProps {
  tabs: readonly Screen[];
  current: Screen;
  canOpen: (screen: Screen) => boolean;
  /** Unread alerts, shown next to « Alertes ». */
  unreadAlerts: number;
  className?: string;
}

const MORE: readonly { screen: Screen; label: string }[] = [
  { screen: 'historique', label: 'Historique' },
  { screen: 'alertes', label: 'Alertes' },
  { screen: 'reglages', label: 'Réglages' },
];

/**
 * Side menu with every screen the user may open; plain links.
 *
 * @param props - Offered tabs, current screen, access check, unread alerts and extra classes.
 * @returns The navigation panel.
 */
export const SideNav = ({ tabs, current, canOpen, unreadAlerts, className }: SideNavProps) => {
  const links = [
    ...TABS.filter((tab) => tabs.includes(tab.screen)),
    ...MORE.filter((item) => canOpen(item.screen)),
  ];
  return (
    <nav
      aria-label="Navigation"
      className={cn(
        'sticky top-6 flex w-[212px] shrink-0 flex-col gap-1 self-start rounded-block bg-surface p-3',
        className,
      )}
    >
      <p className="px-3 pt-2 pb-3 text-lg font-bold">Maison</p>
      {links.map((item) => {
        const active = item.screen === current;
        return (
          <a
            key={item.screen}
            href={routeHref({ screen: item.screen })}
            data-testid={`nav-${item.screen}`}
            aria-current={active ? 'page' : undefined}
            className={cn(
              'flex items-center justify-between rounded-row px-3 py-2.5 text-sm text-ink no-underline',
              active ? 'bg-selected font-bold' : 'font-medium hover:bg-canvas',
            )}
          >
            {item.label}
            {item.screen === 'alertes' && unreadAlerts > 0 && (
              <span className="text-sm font-bold text-danger">{unreadAlerts}</span>
            )}
          </a>
        );
      })}
    </nav>
  );
};
