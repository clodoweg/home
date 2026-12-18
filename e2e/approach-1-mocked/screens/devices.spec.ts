/**
 * Tests: écran Appareils de la refonte (consigne du spa, prises, imprimante, appareils indisponibles).
 */
import { test, expect } from '@playwright/test';
import { mockAllApis } from '../../fixtures/api-mocks';
import { bypassClerkAuth } from '../../fixtures/auth';
import { ADMIN_PROFILE } from '../../fixtures/users';
import { ALL_HA_STATES, WASHING_MACHINE_STATES } from '../../fixtures/mock-data/ha-states';
import { waitForDashboardReady } from '../../helpers/assertions';

test.describe('Écran Appareils', () => {
  test('la consigne du spa monte d’un demi-degré', async ({ page }) => {
    await bypassClerkAuth(page, ADMIN_PROFILE);
    const api = await mockAllApis(page, { userProfile: ADMIN_PROFILE });
    await page.goto('/#appareils');
    await waitForDashboardReady(page);

    const spa = page.getByTestId('devices-spa');
    await expect(spa).toContainText('36,5°');
    await spa.getByRole('button', { name: 'Monter, Consigne' }).click();

    await expect(spa.getByRole('group', { name: 'Consigne' })).toContainText('38,5°');
    await expect
      .poll(() => api.actionCalls.find((call) => call.service === 'set_temperature'))
      .toMatchObject({ domain: 'climate', entity_id: 'climate.spa_thermostat' });
  });

  test('une prise s’éteint aussitôt', async ({ page }) => {
    await bypassClerkAuth(page, ADMIN_PROFILE);
    const api = await mockAllApis(page, { userProfile: ADMIN_PROFILE });
    await page.goto('/#appareils');
    await waitForDashboardReady(page);

    const pc = page.getByTestId('devices-plug-pc').getByRole('switch');
    await expect(pc).toHaveAttribute('aria-checked', 'true');
    await pc.click();

    await expect(pc).toHaveAttribute('aria-checked', 'false');
    await expect
      .poll(() => api.actionCalls.find((call) => call.service === 'turn_off'))
      .toMatchObject({ domain: 'switch', entity_id: 'switch.prise_pc' });
  });

  test('spa et lave-linge absents : « Indisponible »', async ({ page }) => {
    await bypassClerkAuth(page, ADMIN_PROFILE);
    await mockAllApis(page, {
      userProfile: ADMIN_PROFILE,
      haStates: ALL_HA_STATES.map((state) =>
        state.entity_id === 'climate.spa_thermostat' ? { ...state, state: 'unavailable' } : state,
      ).filter((state) => !WASHING_MACHINE_STATES.includes(state)),
    });
    await page.goto('/#appareils');
    await waitForDashboardReady(page);

    await expect(page.getByTestId('devices-spa')).toContainText('Indisponible');
    await expect(page.getByTestId('devices-washer')).toContainText('Indisponible');
    await expect(page.getByTestId('devices-printer')).toBeVisible();
    await expect(page.locator('body')).not.toContainText('NaN');
  });
});
