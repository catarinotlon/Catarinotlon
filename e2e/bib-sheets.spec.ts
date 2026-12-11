import { readFile } from 'node:fs/promises';

import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

import { setEventSettings, TEST_SETTINGS } from './support/database';
import { asAdmin, registerWalkIn } from './support/flows';

test.describe('bib number sheets', () => {
  test.beforeEach(async () => {
    await setEventSettings(TEST_SETTINGS);
  });

  test('an admin prints the bib numbers they choose, two per letter sheet', async ({ browser }) => {
    const name = `Bib ${Date.now()}`;
    await asAdmin(browser, async (admin) => {
      await registerWalkIn(admin, name, { paid: true });

      await admin.getByRole('button', { name: 'Imprimir números' }).click();
      const dialog = admin.getByRole('dialog', { name: 'Imprimir números de corredor' });
      await expect(dialog).toBeVisible();
      await expect(dialog.getByRole('radio', { name: /Solo pagados \(\d+\)/ })).toBeChecked();
      await expect(dialog.getByRole('status')).toContainText(/Se imprimirá/);

      await dialog.getByRole('radio', { name: /Personalizado/ }).check();
      await expect(dialog.getByRole('status')).toContainText('Se imprimirán 0 números');
      await expect(dialog.getByRole('button', { name: 'Descargar PDF' })).toBeDisabled();

      await dialog.getByRole('checkbox', { name: new RegExp(name) }).check();
      await dialog.getByRole('radio', { name: /Dos por hoja/ }).check();
      await expect(dialog.getByRole('status')).toContainText(
        'Se imprimirá 1 número en 1 hoja carta',
      );

      const results = await new AxeBuilder({ page: admin }).include('dialog').analyze();
      expect(results.violations).toEqual([]);

      const download = admin.waitForEvent('download');
      await dialog.getByRole('button', { name: 'Descargar PDF' }).click();
      const file = await download;

      expect(file.suggestedFilename()).toBe('catarinotlon-numeros.pdf');
      const bytes = await readFile(await file.path());
      expect(bytes.subarray(0, 5).toString('latin1')).toBe('%PDF-');
    });
  });

  test('only admins can generate the sheets', async ({ page }) => {
    const response = await page.request.post('/api/admin/bibs', {
      data: { layout: 'full', scope: 'all' },
    });

    expect(response.status()).toBe(404);
  });
});
