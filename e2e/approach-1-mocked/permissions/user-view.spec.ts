/**
 * Tests: vue d'un compte standard — ni caméras, ni énergie, ni historique, ni alertes.
 */
import { test, expect } from '@playwright/test';
import { mockAllApis } from '../../fixtures/api-mocks';
import { bypassClerkAuth } from '../../fixtures/auth';
import { USER_PROFILE } from '../../fixtures/users';
import { ALL_HA_STATES } from '../../fixtures/mock-data/ha-states';
import { navLink, waitForDashboardReady } from '../../helpers/assertions';

test.describe('Standard User Permissions', () => {
  test.beforeEach(async ({ page }) => {
    await bypassClerkAuth(page, USER_PROFILE);
    await mockAllApis(page, { userProfile: USER_PROFILE, haStates: ALL_HA_STATES });
  });

  test("l'alarme sans les caméras", async ({ page }) => {
    await page.goto('/#securite');
    await waitForDashboardReady(page);

    await expect(page.getByTestId('security-alarm')).toBeVisible();
    await expect(page.getByTestId('security-cameras')).toHaveCount(0);
  });

  test("ni Énergie, ni Historique, ni Alertes, même par l'URL", async ({ page }) => {
    await page.goto('/#energie');
    await waitForDashboardReady(page);

    await expect(navLink(page, 'maison')).toBeVisible();
    await expect(navLink(page, 'energie')).toHaveCount(0);
    await expect(page.getByTestId('energy-screen')).toHaveCount(0);
    await page.goto('/#historique');
    await expect(page.getByTestId('history-screen')).toHaveCount(0);
    await page.goto('/#alertes');
    await expect(page.getByTestId('alerts-screen')).toHaveCount(0);
    await expect(page.getByTestId('home-bell')).toHaveCount(0);
  });
});
