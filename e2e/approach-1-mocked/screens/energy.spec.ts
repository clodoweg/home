/**
 * Tests: écran Énergie de la refonte (compteurs en onglets, dernier jour relevé, 30 jours avec les
 * jours non relevés en creux, semaine, lien vers l'historique).
 */
import { test, expect } from '@playwright/test';
import { mockAllApis } from '../../fixtures/api-mocks';
import { bypassClerkAuth } from '../../fixtures/auth';
import { ADMIN_PROFILE } from '../../fixtures/users';
import { waitForDashboardReady } from '../../helpers/assertions';

const localDay = (daysAgo: number) => {
  const date = new Date();
  date.setDate(date.getDate() - daysAgo);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
};

/** 30 days of water ending yesterday (200 L, 220 L the last day), with one day not read yet. */
const WATER = {
  price: 3,
  dailyConsumption: Array.from({ length: 30 }, (_, index) => {
    const daysAgo = 30 - index;
    return {
      date: localDay(daysAgo),
      value: daysAgo === 4 ? 0 : daysAgo === 1 ? 220 : 200,
      isEstimate: false,
    };
  }),
};

test.describe('Écran Énergie', () => {
  test('un compteur : dernier jour, 30 jours avec un creux, semaine', async ({ page }) => {
    await bypassClerkAuth(page, ADMIN_PROFILE);
    await mockAllApis(page, { userProfile: ADMIN_PROFILE, suezData: WATER });
    await page.goto('/#energie');
    await waitForDashboardReady(page);

    const meters = page.getByRole('group', { name: 'Compteur' });
    await expect(meters.getByRole('button')).toHaveText(['Électricité', 'Gaz', 'Eau']);
    await expect(page.getByTestId('energy-last-value')).toContainText('kWh');

    await meters.getByRole('button', { name: 'Eau' }).click();

    await expect(page.getByTestId('energy-last-value')).toHaveText('220 L');
    await expect(page.getByTestId('energy-last-change')).toHaveText('10 % de plus que la veille');
    const bars = page.getByTestId('energy-last-day').locator('[data-bar]');
    await expect(bars).toHaveCount(30);
    await expect(bars.and(page.locator('[data-bar="unknown"]'))).toHaveCount(1);
    await expect(page.getByTestId('energy-week')).toContainText('1 220 L'.replace(' ', '\u202f'));
    await expect(page.locator('body')).not.toContainText('NaN');

    await page.getByTestId('energy-history-link').click();
    await expect(page).toHaveURL(/#historique$/);
  });

  test('un compteur masqué perd son onglet', async ({ page }) => {
    await bypassClerkAuth(page, ADMIN_PROFILE);
    await mockAllApis(page, {
      userProfile: ADMIN_PROFILE,
      widgetPreferences: { ...ADMIN_PROFILE.widgetPreferences, hiddenWidgets: ['gas'] },
    });
    await page.goto('/#energie');
    await waitForDashboardReady(page);

    await expect(page.getByRole('group', { name: 'Compteur' }).getByRole('button')).toHaveText([
      'Électricité',
      'Eau',
    ]);
  });
});
