import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Browser, type Page } from '@playwright/test';

import { registrationOf, setEventSettings, TEST_SETTINGS, uniqueEmail } from './support/database';
import { asAdmin, openReview, PASSWORD, signIn, signUp, uploadReceipt } from './support/flows';

/** Signs a runner up, pays, and has an admin confirm the payment. */
async function confirmedRunner(page: Page, browser: Browser, prefix: string) {
  const email = uniqueEmail(prefix);
  const name = `Revert ${email.slice(prefix.length + 1, prefix.length + 7)}`;
  await signUp(page, email, name);
  await signIn(page, email);
  await uploadReceipt(page);
  await asAdmin(browser, async (admin) => {
    await openReview(admin, name);
    await admin.getByRole('button', { name: 'Confirmar pago' }).click();
    await expect(admin.getByText('Pago confirmado')).toBeVisible();
  });
  return { name, editUrl: `/es/admin/inscripciones/${await registrationOf(email)}` };
}

test.describe('payment reversion', () => {
  test.beforeEach(async () => {
    await setEventSettings(TEST_SETTINGS);
  });

  test('an admin reverts a confirmed payment, giving a reason and their password', async ({
    page,
    browser,
  }) => {
    const runner = await confirmedRunner(page, browser, 'revert');

    await asAdmin(browser, async (admin) => {
      await admin.goto(runner.editUrl);
      await admin.getByRole('button', { name: 'Revertir pago' }).click();
      const dialog = admin.getByRole('dialog', { name: '¿Revertir el pago?' });
      await expect(dialog.getByText(`${runner.name}, titular de la cuenta`)).toBeVisible();

      await dialog.getByRole('radio', { name: 'El monto no coincide' }).check();
      await dialog.getByLabel('Confirma con tu contraseña').fill(PASSWORD);
      await dialog.getByRole('button', { name: 'Revertir pago' }).click();

      const done = admin.getByRole('dialog', { name: 'Pago revertido' });
      await expect(done).toBeVisible({ timeout: 15_000 });
      await expect(done).toContainText(`${runner.name} vuelve a pago pendiente`);
      await done.getByRole('button', { name: 'Ver la inscripción' }).click();

      await expect(done).toBeHidden({ timeout: 15_000 });
      await expect(admin.getByText('Motivo de la reversión')).toBeVisible();
      await expect(admin.getByText('El monto no coincide')).toBeVisible();
      await expect(admin.getByRole('button', { name: 'Revertir pago' })).toHaveCount(0);
    });
  });

  for (const theme of ['light', 'dark'] as const) {
    test(`the revert dialog passes the axe check in the ${theme} theme`, async ({
      page,
      browser,
    }) => {
      const runner = await confirmedRunner(page, browser, `revert-axe-${theme}`);

      await asAdmin(browser, async (admin) => {
        await admin.addInitScript((value) => localStorage.setItem('theme', value), theme);
        await admin.goto(runner.editUrl);
        await admin.getByRole('button', { name: 'Revertir pago' }).click();
        await expect(admin.getByRole('dialog', { name: '¿Revertir el pago?' })).toBeVisible();

        const results = await new AxeBuilder({ page: admin }).analyze();
        expect(results.violations.map((violation) => violation.id)).toEqual([]);
      });
    });
  }
});
