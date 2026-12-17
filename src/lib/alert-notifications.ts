/**
 * alert-notifications — What the app and its service worker share about the admin's alerts:
 * the screen each alert category opens, and how a push payload is read.
 */
import { routeHref, type Screen } from '../app/routes';
import type { NotificationCategory } from '../services/notifications';

/** Message the service worker posts to the open app when a push arrives. */
export const PUSH_RECEIVED_MESSAGE = 'hsh-push-received';

/** Screen that shows what an alert is about, opened when the alert is clicked. */
const CATEGORY_SCREEN: Record<NotificationCategory, Screen> = {
  alarm: 'securite',
  motion: 'securite',
  lights: 'maison',
  temperature: 'maison',
  humidity: 'maison',
  spa: 'appareils',
  fountain: 'chat',
  feeder: 'chat',
  washingMachine: 'appareils',
  printer: 'appareils',
};

/**
 * Link an alert opens: the screen of its subject; the home screen for an unknown category.
 *
 * @param category - Alert category from the back.
 * @returns The hash link, e.g. `#securite`.
 */
export function alertHref(category: string): string {
  return routeHref({ screen: CATEGORY_SCREEN[category as NotificationCategory] ?? 'maison' });
}

/** A push notification as the back sends it. */
export interface AlertPush {
  id: number | null;
  title: string;
  body: string;
  category: string;
}

/**
 * Reads a push payload defensively: a malformed or empty one still gives a notification.
 *
 * @param payload - Parsed JSON of the push, or anything else.
 * @returns Title, body, category and id.
 */
export function parseAlertPush(payload: unknown): AlertPush {
  const data = (payload && typeof payload === 'object' ? payload : {}) as Record<string, unknown>;
  return {
    id: typeof data.id === 'number' ? data.id : null,
    title: typeof data.title === 'string' && data.title ? data.title : 'Home',
    body: typeof data.body === 'string' ? data.body : '',
    category: typeof data.category === 'string' ? data.category : '',
  };
}
