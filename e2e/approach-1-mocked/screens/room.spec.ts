/**
 * Tests: écran Pièce de la refonte (lampes, intensité, température, climatisation).
 */
import { test, expect } from '@playwright/test';
import { mockAllApis } from '../../fixtures/api-mocks';
import { bypassClerkAuth } from '../../fixtures/auth';
import { ADMIN_PROFILE } from '../../fixtures/users';
import { ALL_HA_STATES, HUE_SCENES } from '../../fixtures/mock-data/ha-states';
import { waitForDashboardReady } from '../../helpers/assertions';

test.describe('Écran Pièce', () => {
  test('le › de Maison ouvre la pièce, « + » monte son intensité', async ({ page }) => {
    await bypassClerkAuth(page, ADMIN_PROFILE);
    const api = await mockAllApis(page, { userProfile: ADMIN_PROFILE });
    await page.goto('/');
    await waitForDashboardReady(page);

    await page.getByRole('link', { name: 'Détails, Salon' }).click();

    await expect(page.getByRole('heading', { level: 1, name: 'Salon' })).toBeVisible();
    await expect(page.getByTestId('room-temperature')).toContainText('°');
    // 24 h of temperature and humidity on one chart, an axis each.
    const chart = page.getByTestId('room-climate-chart');
    await expect(chart.getByRole('img', { name: /Température .* ; Humidité/ })).toBeVisible();
    await expect(chart.getByText('Humidité (%, à droite)')).toBeVisible();
    await expect(page.getByTestId('room-climate')).toBeVisible();

    // 200/255 = 78 % : « + » demande 88 %.
    await page.getByRole('button', { name: "Monter l'intensité" }).click();
    await expect
      .poll(() => api.actionCalls.find((call) => call.service === 'turn_on'))
      .toMatchObject({
        domain: 'light',
        entity_id: 'light.salon',
        service_data: { brightness: 224 },
      });
  });

  test('les scènes Hue de la pièce se choisissent', async ({ page }) => {
    await bypassClerkAuth(page, ADMIN_PROFILE);
    const api = await mockAllApis(page, {
      userProfile: ADMIN_PROFILE,
      haStates: [...ALL_HA_STATES, ...HUE_SCENES],
    });
    await page.goto('/#piece/chambre');
    await waitForDashboardReady(page);

    const scenes = page.getByTestId('room-scenes');
    await expect(scenes.getByRole('button')).toHaveText(['Lecture', 'Nuit']);
    await scenes.getByRole('button', { name: 'Lecture' }).click();
    await expect
      .poll(() => api.actionCalls.find((call) => call.domain === 'scene'))
      .toMatchObject({ service: 'turn_on', entity_id: 'scene.chambre_lecture' });
  });

  test('la consigne de la clim se règle par pas', async ({ page }) => {
    await bypassClerkAuth(page, ADMIN_PROFILE);
    const api = await mockAllApis(page, { userProfile: ADMIN_PROFILE });
    await page.goto('/#piece/salon');
    await waitForDashboardReady(page);

    await page.getByRole('button', { name: 'Monter, Consigne' }).click();
    await expect
      .poll(() => api.actionCalls.find((call) => call.service === 'set_temperature'))
      .toMatchObject({ domain: 'climate', entity_id: 'climate.salon' });
  });

  test('une pièce inconnue ramène à Maison', async ({ page }) => {
    await bypassClerkAuth(page, ADMIN_PROFILE);
    await mockAllApis(page, { userProfile: ADMIN_PROFILE });
    await page.goto('/#piece/grenier');
    await waitForDashboardReady(page);

    // The phone home, or the control room on a computer.
    await expect(page.getByTestId(/^(home-screen|control-room)$/)).toBeVisible();
  });
});
