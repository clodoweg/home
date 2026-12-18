/**
 * Reusable helpers for the E2E specs: app ready, navigation, light gauges.
 */

import { expect, Page } from '@playwright/test';

/**
 * Waits for the app shell (header, navigation) to be rendered: the profile and the first data are
 * loaded. A spec opens its screen (`/#securite`…), then relies on web-first assertions (auto-retry),
 * never on `networkidle`, which never settles with the app's polling and camera refreshes.
 */
export async function waitForDashboardReady(page: Page) {
  await expect(page.getByTestId('app-shell')).toBeVisible({ timeout: 15_000 });
}

/**
 * Link of the navigation to a screen: the bottom bar on a phone, the side menu from 1280 px.
 */
export function navLink(page: Page, screen: string) {
  return page.getByTestId(`nav-${screen}`).locator('visible=true');
}

/**
 * Opens a screen through the navigation and waits for its title.
 */
export async function openScreen(page: Page, screen: string, title: string | RegExp) {
  await navLink(page, screen).click();
  await expect(page.getByRole('heading', { level: 1, name: title })).toBeVisible();
}

/**
 * Light gauge of a room in the « Lumières » block (home on a phone, control room on a computer).
 */
export function roomGauge(page: Page, room: string) {
  return page.getByTestId('home-lights').getByRole('button', { name: new RegExp(`^${room}`) });
}
