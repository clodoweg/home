/**
 * Tests: vue admin — tous les écrans, caméras, historique et alertes compris.
 */
import { test, expect } from '@playwright/test';
import { mockAllApis } from '../../fixtures/api-mocks';
import { bypassClerkAuth } from '../../fixtures/auth';
import { ADMIN_PROFILE } from '../../fixtures/users';
import { ALL_HA_STATES } from '../../fixtures/mock-data/ha-states';
import { navLink, waitForDashboardReady } from '../../helpers/assertions';

test.describe('Admin Permissions', () => {
  test.beforeEach(async ({ page }) => {
    await bypassClerkAuth(page, ADMIN_PROFILE);
  });

  test('admin voit tous les onglets et la cloche', async ({ page }) => {
    await mockAllApis(page, { userProfile: ADMIN_PROFILE, haStates: ALL_HA_STATES });
    await page.goto('/#securite');
    await waitForDashboardReady(page);

    for (const screen of ['maison', 'securite', 'energie', 'appareils']) {
      await expect(navLink(page, screen), `onglet ${screen}`).toBeVisible();
    }
    await expect(page.getByTestId('security-alarm')).toBeVisible();
    await expect(page.getByTestId('security-cameras')).toBeVisible();

    await page.goto('/#historique');
    await expect(page.getByTestId('history-screen')).toBeVisible();
    await page.goto('/#alertes');
    await expect(page.getByTestId('alerts-screen')).toBeVisible();
  });
});
