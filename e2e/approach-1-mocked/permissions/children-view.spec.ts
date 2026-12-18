/**
 * Tests: vue enfant — la plus restreinte, et bloquée hors du réseau de la maison.
 */
import { test, expect } from '@playwright/test';
import { mockAllApis } from '../../fixtures/api-mocks';
import { bypassClerkAuth } from '../../fixtures/auth';
import { CHILDREN_PROFILE } from '../../fixtures/users';
import { ALL_HA_STATES } from '../../fixtures/mock-data/ha-states';
import { navLink, waitForDashboardReady } from '../../helpers/assertions';

test.describe('Children Permissions', () => {
  test.beforeEach(async ({ page }) => {
    await bypassClerkAuth(page, CHILDREN_PROFILE);
  });

  test('les lumières et le chat, l’alarme en lecture seule, sans caméras ni énergie', async ({
    page,
  }) => {
    await mockAllApis(page, { userProfile: CHILDREN_PROFILE, haStates: ALL_HA_STATES });
    await page.goto('/#chat');
    await waitForDashboardReady(page);

    await expect(page.getByTestId('cat-screen')).toBeVisible();
    await expect(navLink(page, 'energie')).toHaveCount(0);
    await page.goto('/#securite');
    await expect(page.getByTestId('security-alarm')).toBeVisible();
    await expect(page.getByRole('group', { name: 'Mode de l’alarme' })).toHaveCount(0);
    await expect(page.getByTestId('security-cameras')).toHaveCount(0);
    await page.goto('/#energie');
    await expect(page.getByTestId('energy-screen')).toHaveCount(0);
  });

  test('children est bloqué en accès remote sans permissions', async ({ page }) => {
    await mockAllApis(page, {
      userProfile: CHILDREN_PROFILE,
      overrides: {
        '/api/user/me': async (route) =>
          route.fulfill({
            status: 403,
            contentType: 'application/json',
            body: JSON.stringify({
              error: 'Forbidden: Access restricted to Home WiFi',
              code: 'IP_RESTRICTED',
              detectedIp: '8.8.8.8',
            }),
          }),
      },
    });

    await page.goto('/');

    await expect(
      page.getByText("L'application doit être connectée au WIFI de la maison pour fonctionner"),
    ).toBeVisible({ timeout: 15_000 });
    await expect(page.getByText('Déconnexion')).toBeVisible();
  });
});
