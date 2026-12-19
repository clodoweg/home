/**
 * Tests: écran Maison de la refonte (phrase d'état, alarme, ration, jauges des pièces, températures).
 */
import { test, expect } from '@playwright/test';
import { mockAllApis } from '../../fixtures/api-mocks';
import { bypassClerkAuth } from '../../fixtures/auth';
import { ADMIN_PROFILE, CHILDREN_PROFILE } from '../../fixtures/users';
import { ALL_HA_STATES } from '../../fixtures/mock-data/ha-states';
import { roomGauge, waitForDashboardReady } from '../../helpers/assertions';
import { HUE_SCENES } from '../../fixtures/mock-data/ha-states';

// The phone home (Android PWA); a computer gets the control room (control-room.spec.ts).
test.use({ viewport: { width: 412, height: 915 } });

test.describe('Écran Maison', () => {
  test('phrase, pièces et températures', async ({ page }) => {
    await bypassClerkAuth(page, ADMIN_PROFILE);
    await mockAllApis(page, { userProfile: ADMIN_PROFILE });
    await page.goto('/');
    await waitForDashboardReady(page);

    // Alarme mise dans les données simulées.
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Maison protégée.');
    await expect(roomGauge(page, 'Salon')).toHaveAttribute('aria-pressed', 'true');
    await expect(roomGauge(page, 'Chambre')).toHaveText(/Éteint/);
    await expect(page.getByTestId('home-temperatures')).toContainText('Salon');
    await expect(page.locator('body')).not.toContainText('NaN');
  });

  test("un appui sur une pièce l'éteint aussitôt et appelle Home Assistant", async ({ page }) => {
    await bypassClerkAuth(page, ADMIN_PROFILE);
    const api = await mockAllApis(page, { userProfile: ADMIN_PROFILE });
    await page.goto('/');
    await waitForDashboardReady(page);

    await roomGauge(page, 'Salon').click();

    await expect(roomGauge(page, 'Salon')).toHaveAttribute('aria-pressed', 'false');
    await expect
      .poll(() => api.actionCalls.find((call) => call.service === 'turn_off'))
      .toMatchObject({ domain: 'light', entity_id: 'light.salon' });
  });

  test('un appui long sur une pièce propose ses scènes Hue', async ({ page }) => {
    await bypassClerkAuth(page, ADMIN_PROFILE);
    const api = await mockAllApis(page, {
      userProfile: ADMIN_PROFILE,
      haStates: [...ALL_HA_STATES, ...HUE_SCENES],
    });
    await page.goto('/');
    await waitForDashboardReady(page);

    const gauge = roomGauge(page, 'Chambre');
    const box = await gauge.boundingBox();
    if (!box) throw new Error('jauge Chambre introuvable');
    await page.mouse.move(box.x + 20, box.y + box.height / 2);
    await page.mouse.down();
    // Encore appuyé : la liste s'ouvre d'elle-même.
    const scenes = page.getByTestId('home-scenes');
    await expect(scenes).toBeVisible();
    await page.mouse.up();

    await expect(scenes.getByRole('button')).toHaveText(['Lecture', 'Nuit', '×']);
    // L'appui long n'allume pas la pièce.
    await expect(gauge).toHaveAttribute('aria-pressed', 'false');

    // Un appui ailleurs la referme.
    await page.getByRole('heading', { level: 1 }).click();
    await expect(scenes).toHaveCount(0);

    await gauge.click({ button: 'right' });
    await scenes.getByRole('button', { name: 'Nuit' }).click();
    await expect
      .poll(() => api.actionCalls.find((call) => call.domain === 'scene'))
      .toMatchObject({ service: 'turn_on', entity_id: 'scene.chambre_nuit' });
    await expect(scenes).toHaveCount(0);
  });

  test("« Tout éteindre » n'éteint pas une pièce masquée", async ({ page }) => {
    await bypassClerkAuth(page, ADMIN_PROFILE);
    const api = await mockAllApis(page, {
      userProfile: ADMIN_PROFILE,
      widgetPreferences: { ...ADMIN_PROFILE.widgetPreferences, hiddenRooms: ['Cuisine'] },
    });
    await page.goto('/');
    await waitForDashboardReady(page);
    await expect(roomGauge(page, 'Cuisine')).toHaveCount(0);

    await page.getByTestId('home-all-off').click();

    await expect.poll(() => api.actionCalls.length).toBeGreaterThan(0);
    const ids = api.actionCalls.flatMap((call) => [call.entity_id].flat());
    expect(ids).toContain('light.salon');
    expect(ids).not.toContain('light.cuisine');
  });

  test("l'alarme se coupe en un appui", async ({ page }) => {
    await bypassClerkAuth(page, ADMIN_PROFILE);
    const api = await mockAllApis(page, { userProfile: ADMIN_PROFILE });
    await page.goto('/');
    await waitForDashboardReady(page);

    await page.getByTestId('home-alarm').click();

    await expect(page.getByTestId('home-alarm')).toContainText('Alarme coupée');
    await expect
      .poll(() => api.actionCalls.find((call) => call.domain === 'alarm_control_panel'))
      .toMatchObject({ service: 'alarm_disarm' });
  });

  test('la ration se donne en un appui', async ({ page }) => {
    await bypassClerkAuth(page, ADMIN_PROFILE);
    const api = await mockAllApis(page, { userProfile: ADMIN_PROFILE });
    await page.goto('/');
    await waitForDashboardReady(page);

    await page.getByTestId('home-feed').click();

    await expect(page.getByTestId('home-feed')).toContainText('Ration donnée');
    await expect.poll(() => api.actionCalls.some((call) => call.domain === 'petkit')).toBe(true);
  });

  test("un compte sans l'alarme n'a pas de bouton d'alarme", async ({ page }) => {
    await bypassClerkAuth(page, CHILDREN_PROFILE);
    await mockAllApis(page, {
      userProfile: CHILDREN_PROFILE,
      // Le back ne transmet pas l'alarme à ce groupe.
      haStates: ALL_HA_STATES.filter((s) => !s.entity_id.startsWith('alarm_control_panel.')),
    });
    await page.goto('/');
    await waitForDashboardReady(page);

    await expect(page.getByTestId('home-lights')).toBeVisible();
    await expect(page.getByTestId('home-alarm')).toHaveCount(0);
  });

  test('un capteur indisponible ne montre jamais NaN', async ({ page }) => {
    await bypassClerkAuth(page, ADMIN_PROFILE);
    await mockAllApis(page, {
      userProfile: ADMIN_PROFILE,
      haStates: ALL_HA_STATES.map((s) =>
        s.entity_id === 'sensor.temperature_chambre' ? { ...s, state: 'unavailable' } : s,
      ),
    });
    await page.goto('/');
    await waitForDashboardReady(page);

    await expect(page.getByTestId('home-temperatures')).toContainText('Salon');
    await expect(page.locator('body')).not.toContainText('NaN');
  });
});
