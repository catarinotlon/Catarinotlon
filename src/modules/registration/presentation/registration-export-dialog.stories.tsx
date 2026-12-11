import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect, fn, userEvent, within } from 'storybook/test';

import type { SelectableRunner } from '@/shared/ui/runner-selection-dialog';

import { RegistrationExportDialog, type ExportDownload } from './registration-export-dialog';

const runners: SelectableRunner[] = [
  { id: 'a', runnerName: 'Emilio Cruz', bibNumber: '31758', distance: '3K', paid: true },
  { id: 'b', runnerName: 'Lucía Ortega', bibNumber: '40021', distance: '3K', paid: false },
];

const download = fn<ExportDownload>(async () => 'ok');

const meta = {
  title: 'Registration/RegistrationExportDialog',
  component: RegistrationExportDialog,
  tags: ['autodocs'],
  args: { kind: 'registrations', runners, download },
  beforeEach: () => {
    download.mockReset();
    download.mockImplementation(async () => 'ok');
  },
} satisfies Meta<typeof RegistrationExportDialog>;

export default meta;
type Story = StoryObj<typeof meta>;

/** The registrations export: paid runners by default, and a CSV download. */
export const Registrations: Story = {
  play: async ({ canvasElement }) => {
    const trigger = within(canvasElement).getByRole('button', {
      name: 'Exportar inscripciones',
    });
    await expect(trigger).toHaveClass('border-input-border');
    await userEvent.click(trigger);
    const dialog = within(
      within(document.body).getByRole('dialog', { name: 'Exportar inscripciones' }),
    );
    await expect(dialog.getByRole('group', { name: '¿Qué corredores?' })).toBeVisible();
    await expect(dialog.getByRole('status')).toHaveTextContent('Se exportará 1 corredor.');

    await userEvent.click(dialog.getByRole('radio', { name: /Todos \(2\)/ }));
    await expect(dialog.getByRole('status')).toHaveTextContent('Se exportarán 2 corredores.');
    await userEvent.click(dialog.getByRole('button', { name: 'Descargar CSV' }));
    await expect(download).toHaveBeenCalledWith('registrations', { scope: 'all' });
  },
};

/** The printer's export keeps the look of its button and its own description. */
export const Shirts: Story = {
  args: { kind: 'shirts' },
  play: async ({ canvasElement }) => {
    const trigger = within(canvasElement).getByRole('button', {
      name: 'Exportar playeras para imprenta',
    });
    await expect(trigger).toHaveClass('bg-inverse');
    await userEvent.click(trigger);
    const dialog = within(
      within(document.body).getByRole('dialog', { name: 'Exportar playeras para imprenta' }),
    );
    await expect(dialog.getByText(/para la imprenta/)).toBeVisible();
    await userEvent.click(dialog.getByRole('button', { name: 'Descargar CSV' }));
    await expect(download).toHaveBeenCalledWith('shirts', { scope: 'paid' });
  },
};
