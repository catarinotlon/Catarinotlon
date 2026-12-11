import { readFile } from 'node:fs/promises';

import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Locator, type Page } from '@playwright/test';

import { setEventSettings, TEST_SETTINGS } from './support/database';
import { asAdmin, registerWalkIn } from './support/flows';

/** Downloads the file of an open export dialog and returns its text. */
async function downloadCsv(admin: Page, dialog: Locator) {
  const download = admin.waitForEvent('download');
  await dialog.getByRole('button', { name: 'Descargar CSV' }).click();
  const file = await download;
  return { name: file.suggestedFilename(), text: await readFile(await file.path(), 'utf8') };
}

test.describe('admin exports', () => {
  test.beforeEach(async () => {
    await setEventSettings(TEST_SETTINGS);
  });

  test('an admin chooses which runners each export includes', async ({ browser }) => {
    const stamp = Date.now();
    const paid = `Pagado ${stamp}`;
    const unpaid = `Pendiente ${stamp}`;
    await asAdmin(browser, async (admin) => {
      await registerWalkIn(admin, paid, { paid: true, shirtName: `PAGA${stamp}` });
      await registerWalkIn(admin, unpaid, { paid: false, shirtName: `DEBE${stamp}` });

      await admin.getByRole('button', { name: 'Exportar inscripciones' }).click();
      const registrations = admin.getByRole('dialog', { name: 'Exportar inscripciones' });
      await expect(registrations.getByRole('radio', { name: /Solo pagados/ })).toBeChecked();

      const byDefault = await downloadCsv(admin, registrations);
      expect(byDefault.name).toBe('catarinotlon-registrations.csv');
      expect(byDefault.text).toContain(paid);
      expect(byDefault.text).not.toContain(unpaid);

      await registrations.getByRole('radio', { name: /Todos/ }).check();
      const everyone = await downloadCsv(admin, registrations);
      expect(everyone.text).toContain(paid);
      expect(everyone.text).toContain(`${unpaid},5K,TEST-M,DEBE${stamp},Pendiente`);

      await registrations.getByRole('radio', { name: /Personalizado/ }).check();
      await registrations.getByRole('checkbox', { name: new RegExp(unpaid) }).check();
      await expect(registrations.getByRole('status')).toContainText('Se exportará 1 corredor');
      const picked = await downloadCsv(admin, registrations);
      expect(picked.text).toContain(unpaid);
      expect(picked.text).not.toContain(paid);

      const results = await new AxeBuilder({ page: admin }).include('dialog').analyze();
      expect(results.violations).toEqual([]);
      await registrations.getByRole('button', { name: 'Cerrar' }).click();

      await admin.getByRole('button', { name: 'Exportar playeras para imprenta' }).click();
      const shirts = admin.getByRole('dialog', { name: 'Exportar playeras para imprenta' });
      const printer = await downloadCsv(admin, shirts);
      expect(printer.name).toBe('catarinotlon-shirts.csv');
      expect(printer.text).toContain(`PAGA${stamp}`);
      expect(printer.text).not.toContain(`DEBE${stamp}`);
    });
  });
});
