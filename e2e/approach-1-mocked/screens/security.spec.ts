/**
 * Tests: écran Sécurité de la refonte (modes de l'alarme, caméras sans capture au chargement,
 * détections).
 */
import { test, expect } from '@playwright/test';
import { mockAllApis } from '../../fixtures/api-mocks';
import { bypassClerkAuth } from '../../fixtures/auth';
import { ADMIN_PROFILE, USER_PROFILE } from '../../fixtures/users';
import { waitForDashboardReady } from '../../helpers/assertions';

test.describe('Écran Sécurité', () => {
  test('« Nuit » met l’alarme en mode nuit', async ({ page }) => {
    await bypassClerkAuth(page, ADMIN_PROFILE);
    const api = await mockAllApis(page, { userProfile: ADMIN_PROFILE });
    await page.goto('/#securite');
    await waitForDashboardReady(page);

    const alarm = page.getByTestId('security-alarm');
    // Its last 24 h stay readable: the band and the list of changes.
    await expect(alarm.getByRole('img', { name: /Alarme sur 24 heures/ })).toBeVisible();
    await expect(alarm.getByTestId('security-journal')).toBeVisible();
    await alarm.getByRole('button', { name: 'Nuit' }).click();

    await expect(alarm.getByRole('button', { name: 'Nuit' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    await expect(alarm).toContainText('Mise en mode nuit');
    await expect
      .poll(() => api.actionCalls.find((call) => call.service === 'alarm_arm_night'))
      .toMatchObject({ entity_id: 'alarm_control_panel.alarme_maison' });
  });

  test('une photo seulement sur demande', async ({ page }) => {
    await bypassClerkAuth(page, ADMIN_PROFILE);
    await mockAllApis(page, { userProfile: ADMIN_PROFILE });
    const snapshots: string[] = [];
    page.on('request', (request) => {
      if (request.url().includes('/api/arlo/snapshot/')) snapshots.push(request.url());
    });
    await page.goto('/#securite');
    await waitForDashboardReady(page);

    const camera = page.getByTestId('security-camera-jardin');
    await expect(camera).toBeVisible();
    await expect(page.getByTestId('security-detections')).toBeVisible();
    expect(snapshots).toHaveLength(0);

    await camera.getByRole('button', { name: 'Prendre une photo' }).click();

    await expect.poll(() => snapshots.length).toBe(1);
    expect(snapshots[0]).toContain('camera.aarlo_jardin');
  });

  test('sans le droit caméras, seule l’alarme reste', async ({ page }) => {
    await bypassClerkAuth(page, USER_PROFILE);
    await mockAllApis(page, { userProfile: USER_PROFILE });
    await page.goto('/#securite');
    await waitForDashboardReady(page);

    await expect(page.getByTestId('security-screen')).toBeVisible();
    await expect(page.getByTestId('security-cameras')).toHaveCount(0);
    await expect(page.getByTestId('security-detections')).toHaveCount(0);
  });
});
