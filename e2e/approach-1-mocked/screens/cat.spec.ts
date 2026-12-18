/**
 * Tests: écran Le chat de la refonte (ration, repas du jour, 7 derniers jours, fontaine).
 */
import { test, expect } from '@playwright/test';
import { mockAllApis } from '../../fixtures/api-mocks';
import { bypassClerkAuth } from '../../fixtures/auth';
import { ADMIN_PROFILE } from '../../fixtures/users';
import { waitForDashboardReady } from '../../helpers/assertions';

test.describe('Écran Le chat', () => {
  test('une ration se sert en un appui et apparaît sur la frise du jour', async ({ page }) => {
    await bypassClerkAuth(page, ADMIN_PROFILE);
    const api = await mockAllApis(page, { userProfile: ADMIN_PROFILE });
    await page.goto('/#chat');
    await waitForDashboardReady(page);

    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Le chat');
    const meals = page.getByTestId('cat-today').locator('[data-meal]');
    await expect(meals.first()).toBeVisible();
    const before = await meals.count();

    await page.getByTestId('cat-feed').click();

    await expect(page.getByTestId('cat-feed')).toHaveText('Ration donnée');
    await expect(meals).toHaveCount(before + 1);
    await expect
      .poll(() => api.actionCalls.find((call) => call.domain === 'petkit'))
      .toMatchObject({ service: 'feed' });
  });

  test('7 jours de rations et la fontaine', async ({ page }) => {
    await bypassClerkAuth(page, ADMIN_PROFILE);
    await mockAllApis(page, { userProfile: ADMIN_PROFILE });
    await page.goto('/#chat');
    await waitForDashboardReady(page);

    await expect(page.getByTestId('cat-week').locator('[data-bar]')).toHaveCount(7);
    await expect(page.getByTestId('cat-fountain-water')).toHaveText('Normale');
    await expect(page.getByTestId('cat-fountain-visits')).toHaveText('2');
    await expect(page.getByTestId('cat-fountain-filter')).toHaveText('85 %');
    await expect(page.locator('body')).not.toContainText('NaN');
  });

  test('Petkit lent : un squelette en attendant', async ({ page }) => {
    await bypassClerkAuth(page, ADMIN_PROFILE);
    await mockAllApis(page, { userProfile: ADMIN_PROFILE });
    let release = () => {};
    const held = new Promise<void>((resolve) => (release = resolve));
    await page.route('**/api/petkit**', async (route) => {
      await held;
      await route.fallback();
    });
    await page.goto('/#chat');
    await waitForDashboardReady(page);

    await expect(page.getByTestId('cat-loading')).toBeVisible();
    release();
    await expect(page.getByTestId('cat-feed')).toBeVisible();
  });
});
