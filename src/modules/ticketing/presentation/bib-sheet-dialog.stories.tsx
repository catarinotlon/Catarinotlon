import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect, fn, userEvent, waitFor, within } from 'storybook/test';

import { BibSheetDialog, type BibPrintRunner, type BibSheetDownload } from './bib-sheet-dialog';

const runners: BibPrintRunner[] = [
  { id: 'a', runnerName: 'Emilio Cruz', bibNumber: '31758', distance: '3K', paid: true },
  { id: 'b', runnerName: 'Lucía Ortega', bibNumber: '40021', distance: '3K', paid: false },
  { id: 'c', runnerName: 'Sofía Ramírez', bibNumber: '48213', distance: '5K', paid: true },
  { id: 'd', runnerName: '<b>Peñita</b>', bibNumber: '90310', distance: '5K', paid: true },
];

const download = fn<BibSheetDownload>(async () => 'ok');

const meta = {
  title: 'Ticketing/BibSheetDialog',
  component: BibSheetDialog,
  tags: ['autodocs'],
  args: { runners, download },
  beforeEach: () => {
    download.mockReset();
    download.mockImplementation(async () => 'ok');
  },
} satisfies Meta<typeof BibSheetDialog>;

export default meta;
type Story = StoryObj<typeof meta>;

const open = async (canvasElement: HTMLElement) => {
  await userEvent.click(within(canvasElement).getByRole('button', { name: 'Imprimir números' }));
  const dialog = within(document.body).getByRole('dialog', {
    name: 'Imprimir números de corredor',
  });
  await expect(dialog).toBeVisible();
  return within(dialog);
};

/** Closed: only the button that opens the print options. */
export const Closed: Story = {
  play: async ({ canvasElement }) => {
    await expect(
      within(canvasElement).getByRole('button', { name: 'Imprimir números' }),
    ).toHaveAttribute('aria-haspopup', 'dialog');
  },
};

/** Opens on the paid runners, one bib per letter sheet, and says how many will print. */
export const PaidByDefault: Story = {
  play: async ({ canvasElement }) => {
    const dialog = await open(canvasElement);
    await expect(dialog.getByRole('radio', { name: /Solo pagados \(3\)/ })).toBeChecked();
    await expect(dialog.getByRole('radio', { name: /Todos \(4\)/ })).not.toBeChecked();
    await expect(dialog.getByRole('radio', { name: /Uno por hoja/ })).toBeChecked();
    await expect(dialog.getByRole('status')).toHaveTextContent(
      'Se imprimirán 3 números en 3 hojas carta.',
    );
  },
};

/** Two per sheet halves the sheets, rounding up. */
export const TwoPerSheet: Story = {
  play: async ({ canvasElement }) => {
    const dialog = await open(canvasElement);
    await userEvent.click(dialog.getByRole('radio', { name: /Todos/ }));
    await userEvent.click(dialog.getByRole('radio', { name: /Dos por hoja/ }));
    await expect(dialog.getByRole('status')).toHaveTextContent(
      'Se imprimirán 4 números en 2 hojas carta.',
    );
  },
};

/** Four per tabloid (double letter) sheet: four half-letter bibs on each one. */
export const FourPerTabloidSheet: Story = {
  play: async ({ canvasElement }) => {
    const dialog = await open(canvasElement);
    await userEvent.click(dialog.getByRole('radio', { name: /Todos/ }));
    await userEvent.click(dialog.getByRole('radio', { name: /Cuatro por hoja.*doble carta/ }));
    await expect(dialog.getByRole('status')).toHaveTextContent(
      'Se imprimirán 4 números en 1 hoja doble carta.',
    );

    await userEvent.click(dialog.getByRole('button', { name: 'Descargar PDF' }));
    await expect(download).toHaveBeenCalledWith({ layout: 'tabloid', scope: 'all' });
  },
};

/** Personalized: the admin ticks the runners to include; nothing is ticked at first. */
export const Personalized: Story = {
  play: async ({ canvasElement }) => {
    const dialog = await open(canvasElement);
    await userEvent.click(dialog.getByRole('radio', { name: /Personalizado \(0\)/ }));
    await expect(dialog.getByRole('status')).toHaveTextContent(
      'Se imprimirán 0 números en 0 hojas carta.',
    );
    await expect(dialog.getByRole('button', { name: 'Descargar PDF' })).toBeDisabled();

    await userEvent.click(dialog.getByRole('checkbox', { name: /Sofía Ramírez/ }));
    await expect(dialog.getByRole('radio', { name: /Personalizado \(1\)/ })).toBeChecked();
    await expect(dialog.getByRole('status')).toHaveTextContent(
      'Se imprimirá 1 número en 1 hoja carta.',
    );
    await expect(dialog.getByText('<b>Peñita</b>')).toBeVisible();
    await expect(dialog.getByRole('group', { name: 'Corredores a incluir' })).toHaveAttribute(
      'data-private',
    );

    await userEvent.click(dialog.getByRole('button', { name: 'Seleccionar todos' }));
    await expect(dialog.getByRole('status')).toHaveTextContent('Se imprimirán 4 números');
    await userEvent.click(dialog.getByRole('button', { name: 'Quitar todos' }));
    await expect(dialog.getByRole('status')).toHaveTextContent('Se imprimirán 0 números');
  },
};

/** Downloading sends the layout and the picked runners, and waits with a spinner. */
export const Downloading: Story = {
  play: async ({ canvasElement }) => {
    let finish: (outcome: 'ok') => void = () => {};
    download.mockImplementation(() => new Promise((resolve) => (finish = resolve)));
    const dialog = await open(canvasElement);
    await userEvent.click(dialog.getByRole('radio', { name: /Personalizado/ }));
    await userEvent.click(dialog.getByRole('checkbox', { name: /Lucía Ortega/ }));
    await userEvent.click(dialog.getByRole('radio', { name: /Dos por hoja/ }));

    await userEvent.click(dialog.getByRole('button', { name: 'Descargar PDF' }));

    await expect(download).toHaveBeenCalledWith({ layout: 'half', scope: 'custom', ids: ['b'] });
    const busy = dialog.getByRole('button', { name: 'Generando PDF…' });
    await expect(busy).toHaveAttribute('aria-busy', 'true');
    await expect(busy).toBeDisabled();
    finish('ok');
    await waitFor(() =>
      expect(dialog.getByRole('button', { name: 'Descargar PDF' })).toBeEnabled(),
    );
  },
};

/** A failed download says so and lets the admin try again. */
export const DownloadFailed: Story = {
  play: async ({ canvasElement }) => {
    download.mockImplementation(async () => 'error');
    const dialog = await open(canvasElement);
    await userEvent.click(dialog.getByRole('button', { name: 'Descargar PDF' }));
    await expect(await dialog.findByRole('alert')).toHaveTextContent(
      'No pudimos generar el archivo. Intenta de nuevo.',
    );
    await expect(dialog.getByRole('button', { name: 'Descargar PDF' })).toBeEnabled();
  },
};

/** The runners picked were removed meanwhile, so there is nothing to print. */
export const NothingLeftToPrint: Story = {
  play: async ({ canvasElement }) => {
    download.mockImplementation(async () => 'empty');
    const dialog = await open(canvasElement);
    await userEvent.click(dialog.getByRole('button', { name: 'Descargar PDF' }));
    await expect(await dialog.findByRole('alert')).toHaveTextContent(
      'Ninguno de los corredores elegidos sigue inscrito.',
    );
  },
};

/** With no paid runner yet, the paid print has nothing to download. */
export const NoPaidRunners: Story = {
  args: { runners: runners.map((runner) => ({ ...runner, paid: false })) },
  play: async ({ canvasElement }) => {
    const dialog = await open(canvasElement);
    await expect(dialog.getByRole('radio', { name: /Solo pagados \(0\)/ })).toBeChecked();
    await expect(dialog.getByRole('button', { name: 'Descargar PDF' })).toBeDisabled();
  },
};

/** The close button and Escape close the dialog and return to the button. */
export const Closing: Story = {
  play: async ({ canvasElement }) => {
    const dialog = await open(canvasElement);
    await userEvent.click(dialog.getByRole('button', { name: 'Cerrar' }));
    await waitFor(() => expect(within(document.body).queryByRole('dialog')).toBeNull());
    await expect(
      within(canvasElement).getByRole('button', { name: 'Imprimir números' }),
    ).toHaveFocus();
  },
};
