/** TabBar — Bottom navigation of the phone layout: one pill per tab the user is offered. */
import { routeHref, TABS, type Screen } from './routes';
import { cn } from '../lib/utils';

interface TabBarProps {
  tabs: readonly Screen[];
  /** Tab of the current screen (a room counts as home), highlighted. */
  current: Screen;
  className?: string;
}

/**
 * Bottom bar with the offered tabs; plain links, so the back button and reloads just work.
 *
 * @param props - Offered tabs, current one and extra classes.
 * @returns The navigation bar.
 */
export const TabBar = ({ tabs, current, className }: TabBarProps) => (
  <nav
    aria-label="Navigation"
    className={cn(
      'fixed inset-x-0 bottom-0 z-30 flex justify-around border-t border-line bg-surface px-2 pt-2 pb-[max(0.875rem,env(safe-area-inset-bottom))]',
      className,
    )}
  >
    {TABS.filter((tab) => tabs.includes(tab.screen)).map((tab) => {
      const active = tab.screen === current;
      return (
        <a
          key={tab.screen}
          href={routeHref({ screen: tab.screen })}
          data-testid={`nav-${tab.screen}`}
          aria-current={active ? 'page' : undefined}
          className={cn(
            'rounded-full px-3.5 py-2 text-[13px] no-underline',
            active ? 'bg-selected font-bold text-ink' : 'font-medium text-muted',
          )}
        >
          {tab.label}
        </a>
      );
    })}
  </nav>
);
