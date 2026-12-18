/**
 * Tests: écran Réglages de la refonte (pièces affichées, seuils, thème, catégories d’alertes).
 */
import { test, expect } from '@playwright/test';
import { mockAllApis } from '../../fixtures/api-mocks';
import { bypassClerkAuth } from '../../fixtures/auth';
import { ADMIN_PROFILE } from '../../fixtures/users';
import { roomGauge, waitForDashboardReady } from '../../helpers/assertions';

test.describe('Écran Réglages', () => {
  test('masquer une pièce la retire de Maison et de « Tout éteindre »', async ({ page }) => {
    await bypassClerkAuth(page, ADMIN_PROFILE);
    const api = await mockAllApis(page, { userProfile: ADMIN_PROFILE });
    await page.goto('/#reglages');
    await waitForDashboardReady(page);

    await page.getByTestId('settings-rooms').locator('summary').click();
    await page.getByRole('switch', { name: 'Cuisine' }).click();
    await expect
      .poll(() => api.preferenceUpdates.find((update) => update.hiddenRooms))
      .toMatchObject({ hiddenRooms: ['Cuisine'] });

    await page.goto('/#maison');
    await expect(roomGauge(page, 'Salon')).toBeVisible();
    await expect(roomGauge(page, 'Cuisine')).toHaveCount(0);
    await page.getByTestId('home-all-off').click();
    await expect.poll(() => api.actionCalls.length).toBeGreaterThan(0);
    const ids = api.actionCalls.flatMap((call) => [call.entity_id].flat());
    expect(ids).not.toContain('light.cuisine');
  });

  test('un seuil refusé par le serveur est annulé et expliqué', async ({ page }) => {
    await bypassClerkAuth(page, ADMIN_PROFILE);
    await mockAllApis(page, {
      userProfile: ADMIN_PROFILE,
      overrides: {
        '/api/user/preferences': (route) =>
          route.request().method() === 'GET'
            ? route.fallback()
            : route.fulfill({
                status: 500,
                contentType: 'application/json',
                body: JSON.stringify({ error: 'Internal Server Error' }),
              }),
      },
    });
    await page.goto('/#reglages');
    await waitForDashboardReady(page);

    await page.getByTestId('settings-thresholds').locator('summary').click();
    const field = page.getByLabel('Orange Max (°C)').first();
    await expect(field).toHaveValue('25');
    await field.fill('27');
    await page.getByRole('button', { name: 'Sauvegarder les seuils' }).click();

    await expect(page.getByRole('status').filter({ hasText: 'Erreur' })).toHaveText(
      'Erreur lors de la sauvegarde.',
    );
  });

  test('le thème Sombre s’applique et s’enregistre', async ({ page }) => {
    await bypassClerkAuth(page, ADMIN_PROFILE);
    const api = await mockAllApis(page, { userProfile: { ...ADMIN_PROFILE, theme: 'light' } });
    await page.goto('/#reglages');
    await waitForDashboardReady(page);
    await expect(page.locator('html')).not.toHaveClass(/dark/);

    await page
      .getByRole('group', { name: 'Thème' })
      .getByRole('button', { name: 'Sombre' })
      .click();

    await expect(page.locator('html')).toHaveClass(/dark/);
    await expect.poll(() => api.preferenceUpdates.find((u) => u.theme)?.theme).toBe('dark');
  });

  test("une catégorie d'alerte activée par défaut se coupe et s'enregistre", async ({ page }) => {
    await bypassClerkAuth(page, ADMIN_PROFILE);
    const { preferenceUpdates } = await mockAllApis(page, { userProfile: ADMIN_PROFILE });
    await page.goto('/#reglages');
    await waitForDashboardReady(page);

    await page.getByTestId('settings-alerts').locator('summary').click();
    // B22: a category without a stored preference is on; one click must switch it off.
    const alarm = page.getByRole('button', { name: /^Alarme Activation/ });
    await expect(alarm).toHaveAttribute('aria-pressed', 'true');
    await alarm.click();
    await expect(alarm).toHaveAttribute('aria-pressed', 'false');
    await page.getByRole('button', { name: /Enregistrer/ }).click();

    await expect
      .poll(() => preferenceUpdates.find((u) => u.notificationPreferences))
      .toMatchObject({ notificationPreferences: { alarm: false } });
  });
});
