/** routes — The app's screens, kept in the URL hash (`#piece/salon`), links to them, and the tabs a user is offered. */

export type Screen =
  | 'maison'
  | 'piece'
  | 'chat'
  | 'securite'
  | 'energie'
  | 'historique'
  | 'appareils'
  | 'alertes'
  | 'reglages';

/** A screen and, for a room, which one (its slug). */
export interface Route {
  screen: Screen;
  param?: string;
}

const SCREENS: readonly Screen[] = [
  'maison',
  'piece',
  'chat',
  'securite',
  'energie',
  'historique',
  'appareils',
  'alertes',
  'reglages',
];

/** Sections of the previous app, still in alerts already sent (push, bell). */
const LEGACY_SCREENS: Record<string, Screen> = {
  accueil: 'maison',
  animaux: 'chat',
};

const isScreen = (value: string): value is Screen => (SCREENS as readonly string[]).includes(value);

const decode = (value: string) => {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
};

/**
 * Reads the route named by a URL hash. Links of the previous app (`#securite/alarm`,
 * `#animaux/feeder`) open the screen that now shows the same thing; anything unknown opens home.
 *
 * @param hash - `window.location.hash`, with or without its `#`.
 * @returns The route.
 */
export function parseRoute(hash: string): Route {
  const [head = '', param] = hash.replace(/^#/, '').split('/');
  const screen = LEGACY_SCREENS[head] ?? (isScreen(head) ? head : 'maison');
  if (screen !== 'piece') return { screen };
  return param ? { screen, param: decode(param) } : { screen: 'maison' };
}

/**
 * Link to a route, for a plain `<a href>`.
 *
 * @param route - The screen and its parameter.
 * @returns The hash, e.g. `#piece/salon`.
 */
export function routeHref(route: Route): string {
  return route.param ? `#${route.screen}/${encodeURIComponent(route.param)}` : `#${route.screen}`;
}

/** The tabs of the bottom bar (and the first links of the side menu), in order. */
export const TABS: readonly { screen: Screen; label: string }[] = [
  { screen: 'maison', label: 'Maison' },
  { screen: 'securite', label: 'Sécurité' },
  { screen: 'energie', label: 'Énergie' },
  { screen: 'appareils', label: 'Appareils' },
];

/** What decides the tabs a user sees. */
export interface TabAccess {
  /** History right: energy figures come from the history routes of the back. */
  history: boolean;
  /** Alarm or cameras visible to this user. */
  securityVisible: boolean;
  /** At least one device (spa, washing machine, printer, plugs) visible. */
  devicesVisible: boolean;
}

/**
 * Tabs offered to a user: home always, the others when they have something to show.
 *
 * @param access - Rights and visibility of the user.
 * @returns The screens of the tabs, in order.
 */
export function visibleTabs(access: TabAccess): Screen[] {
  const offered: Record<Screen, boolean> = {
    maison: true,
    securite: access.securityVisible,
    energie: access.history,
    appareils: access.devicesVisible,
    piece: false,
    chat: false,
    historique: false,
    alertes: false,
    reglages: false,
  };
  return TABS.map((tab) => tab.screen).filter((screen) => offered[screen]);
}
