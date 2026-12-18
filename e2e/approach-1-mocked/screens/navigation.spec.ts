/**
 * Tests: navigation de la refonte (barre basse sur téléphone, menu latéral dès 1280 px), retour
 * arrière, onglets selon les droits, anciens liens d'alerte.
 */
import { test, expect } from '@playwright/test';
import { mockAllApis } from '../../fixtures/api-mocks';
import { bypassClerkAuth } from '../../fixtures/auth';
import { ADMIN_PROFILE, USER_PROFILE } from '../../fixtures/users';
import { navLink, openScreen, waitForDashboardReady } from '../../helpers/assertions';

test.describe('Navigation', () => {
  test('les onglets mènent à leur écran et le retour arrière revient au précédent', async ({
    page,
  }) => {
    await bypassClerkAuth(page, ADMIN_PROFILE);
    await mockAllApis(page, { userProfile: ADMIN_PROFILE });
    await page.goto('/');
    await waitForDashboardReady(page);

    await openScreen(page, 'securite', 'Sécurité');
    await openScreen(page, 'energie', 'Énergie');
    await openScreen(page, 'appareils', 'Appareils');
    await expect(navLink(page, 'appareils')).toHaveAttribute('aria-current', 'page');

    await page.goBack();
    await expect(page.getByRole('heading', { level: 1, name: 'Énergie' })).toBeVisible();
    await expect(page).toHaveURL(/#energie$/);
  });

  test("un compte sans droit historique n'a ni Énergie ni Historique", async ({ page }) => {
    await bypassClerkAuth(page, USER_PROFILE);
    await mockAllApis(page, { userProfile: USER_PROFILE });
    await page.goto('/#historique');
    await waitForDashboardReady(page);

    await expect(navLink(page, 'maison')).toBeVisible();
    await expect(navLink(page, 'energie')).toHaveCount(0);
    await expect(page.getByRole('heading', { level: 1, name: 'Historique' })).toHaveCount(0);
  });

  test("un ancien lien d'alerte ouvre le nouvel écran", async ({ page }) => {
    await bypassClerkAuth(page, ADMIN_PROFILE);
    await mockAllApis(page, { userProfile: ADMIN_PROFILE });
    await page.goto('/#animaux/feeder');
    await waitForDashboardReady(page);

    await expect(page.getByRole('heading', { level: 1, name: 'Le chat' })).toBeVisible();
  });
});
