/**
 * Tests: salle de contrôle sur ordinateur (≥ 1280 px) : toute la maison sur une page, et les
 * actions courantes sans la quitter.
 */
import { test, expect } from '@playwright/test';
import { mockAllApis } from '../../fixtures/api-mocks';
import { bypassClerkAuth } from '../../fixtures/auth';
import { ADMIN_PROFILE, USER_PROFILE } from '../../fixtures/users';
import { waitForDashboardReady } from '../../helpers/assertions';

// A computer screen, whatever the project.
test.use({ viewport: { width: 1440, height: 900 } });

test.describe('Salle de contrôle', () => {
  test('tous les blocs sur une page, et les actions sans la quitter', async ({ page }) => {
    await bypassClerkAuth(page, ADMIN_PROFILE);
    const api = await mockAllApis(page, { userProfile: ADMIN_PROFILE });
    await page.goto('/');
    await waitForDashboardReady(page);

    const room = page.getByTestId('control-room');
    for (const id of [
      'home-lights',
      'home-temperatures',
      'control-energy',
      'control-year',
      'security-cameras',
      'control-devices',
      'control-cat',
      'control-alarm',
      'control-alerts',
      'control-curves',
      'control-forecast',
      'security-detections',
    ]) {
      await expect(room.getByTestId(id)).toBeVisible();
    }
    // Every air conditioner (salon and chambre), never the spa's thermostat.
    await expect(room.getByTestId('room-climate')).toHaveCount(2);

    await room
      .getByTestId('home-lights')
      .getByRole('button', { name: /^Salon/ })
      .click();
    await room.getByTestId('control-alarm').getByRole('button', { name: 'Nuit' }).click();
    await room.getByTestId('home-feed').click();

    await expect
      .poll(() => api.actionCalls.map((call) => `${call.domain}.${call.service}`))
      .toEqual(
        expect.arrayContaining([
          'light.turn_off',
          'alarm_control_panel.alarm_arm_night',
          'petkit.feed',
        ]),
      );
    await expect(page).toHaveURL(/\/(#maison)?$/);
  });

  test('sans les droits caméras ni historique, ces blocs manquent', async ({ page }) => {
    await bypassClerkAuth(page, USER_PROFILE);
    await mockAllApis(page, { userProfile: USER_PROFILE });
    await page.goto('/');
    await waitForDashboardReady(page);

    await expect(page.getByTestId('control-room')).toBeVisible();
    await expect(page.getByTestId('security-cameras')).toHaveCount(0);
    await expect(page.getByTestId('control-energy')).toHaveCount(0);
    await expect(page.getByTestId('control-year')).toHaveCount(0);
    await expect(page.getByTestId('control-alerts')).toHaveCount(0);
    await expect(page.getByTestId('control-curves')).toHaveCount(0);
    await expect(page.getByTestId('security-detections')).toHaveCount(0);
  });
});
