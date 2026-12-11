import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect, fn, userEvent, waitFor, within } from 'storybook/test';

import {
  RunnerSelectionDialog,
  type RunnerChoice,
  type SelectableRunner,
} from './runner-selection-dialog';

const runners: SelectableRunner[] = [
  { id: 'a', runnerName: 'Emilio Cruz', bibNumber: '31758', distance: '3K', paid: true },
  { id: 'b', runnerName: 'Lucía Ortega', bibNumber: '40021', distance: '3K', paid: false },
  { id: 'c', runnerName: 'Sofía Ramírez', bibNumber: '48213', distance: '5K', paid: true },
  { id: 'd', runnerName: '<b>Peñita</b>', bibNumber: '90310', distance: '5K', paid: true },
];

const onDownload = fn<(choice: RunnerChoice) => Promise<'ok' | 'empty' | 'error'>>(
  async () => 'ok',
);

const meta = {
  title: 'Shared/RunnerSelectionDialog',
  component: RunnerSelectionDialog,
  tags: ['autodocs'],
  args: {
    triggerLabel: 'Exportar inscripciones',
    title: 'Exportar inscripciones',
    intro: 'Descarga un archivo CSV.',
    scopeLegend: '¿Qué corredores?',
    runners,
    summary: (count: number) => `Se exportarán ${count} corredores.`,
    downloadLabel: 'Descargar CSV',
    pendingLabel: 'Generando CSV…',
    onDownload,
  },
  beforeEach: () => {
    onDownload.mockReset();
    onDownload.mockImplementation(async () => 'ok');
  },
} satisfies Meta<typeof RunnerSelectionDialog>;

export default meta;
type Story = StoryObj<typeof meta>;

const open = async (canvasElement: HTMLElement) => {
  await userEvent.click(
    within(canvasElement).getByRole('button', { name: 'Exportar inscripciones' }),
  );
  const dialog = within(document.body).getByRole('dialog', { name: 'Exportar inscripciones' });
  await expect(dialog).toBeVisible();
  return within(dialog);
};

/** Closed: only the button that opens the choices. */
export const Closed: Story = {
  play: async ({ canvasElement }) => {
    await expect(
      within(canvasElement).getByRole('button', { name: 'Exportar inscripciones' }),
    ).toHaveAttribute('aria-haspopup', 'dialog');
  },
};

/** The trigger can take the look of the button it replaces. */
export const InverseTrigger: Story = {
  args: { triggerVariant: 'inverse' },
  play: async ({ canvasElement }) => {
    await expect(
      within(canvasElement).getByRole('button', { name: 'Exportar inscripciones' }),
    ).toHaveClass('bg-inverse');
  },
};

/** Opens on the paid runners; every choice says how many runners it takes. */
export const PaidByDefault: Story = {
  play: async ({ canvasElement }) => {
    const dialog = await open(canvasElement);
    await expect(dialog.getByRole('group', { name: '¿Qué corredores?' })).toBeVisible();
    await expect(dialog.getByRole('radio', { name: /Solo pagados \(3\)/ })).toBeChecked();
    await expect(dialog.getByRole('radio', { name: /Todos \(4\)/ })).not.toBeChecked();
    await expect(dialog.getByRole('radio', { name: /Personalizado \(0\)/ })).not.toBeChecked();
    await expect(dialog.getByRole('status')).toHaveTextContent('Se exportarán 3 corredores.');
  },
};

/** Personalized: the admin ticks the runners to include; nothing is ticked at first. */
export const Personalized: Story = {
  play: async ({ canvasElement }) => {
    const dialog = await open(canvasElement);
    await userEvent.click(dialog.getByRole('radio', { name: /Personalizado/ }));
    await expect(dialog.getByRole('button', { name: 'Descargar CSV' })).toBeDisabled();

    await userEvent.click(dialog.getByRole('checkbox', { name: /Sofía Ramírez/ }));
    await expect(dialog.getByRole('radio', { name: /Personalizado \(1\)/ })).toBeChecked();
    await expect(dialog.getByRole('status')).toHaveTextContent('Se exportarán 1 corredores.');
    await expect(dialog.getByText('<b>Peñita</b>')).toBeVisible();
    await expect(dialog.getByRole('group', { name: 'Corredores a incluir' })).toHaveAttribute(
      'data-private',
    );

    await userEvent.click(dialog.getByRole('button', { name: 'Seleccionar todos' }));
    await expect(dialog.getByRole('status')).toHaveTextContent('Se exportarán 4 corredores.');
    await userEvent.click(dialog.getByRole('button', { name: 'Quitar todos' }));
    await expect(dialog.getByRole('status')).toHaveTextContent('Se exportarán 0 corredores.');
  },
};

/** Downloading sends the choice and waits with a spinner. */
export const Downloading: Story = {
  play: async ({ canvasElement }) => {
    let finish: (outcome: 'ok') => void = () => {};
    onDownload.mockImplementation(() => new Promise((resolve) => (finish = resolve)));
    const dialog = await open(canvasElement);
    await userEvent.click(dialog.getByRole('radio', { name: /Personalizado/ }));
    await userEvent.click(dialog.getByRole('checkbox', { name: /Lucía Ortega/ }));

    await userEvent.click(dialog.getByRole('button', { name: 'Descargar CSV' }));

    await expect(onDownload).toHaveBeenCalledWith({ scope: 'custom', ids: ['b'] });
    const busy = dialog.getByRole('button', { name: 'Generando CSV…' });
    await expect(busy).toHaveAttribute('aria-busy', 'true');
    await expect(busy).toBeDisabled();
    finish('ok');
    await waitFor(() =>
      expect(dialog.getByRole('button', { name: 'Descargar CSV' })).toBeEnabled(),
    );
  },
};

/** The paid and all choices send no list of runners. */
export const DownloadingEveryone: Story = {
  play: async ({ canvasElement }) => {
    const dialog = await open(canvasElement);
    await userEvent.click(dialog.getByRole('radio', { name: /Todos/ }));
    await userEvent.click(dialog.getByRole('button', { name: 'Descargar CSV' }));
    await expect(onDownload).toHaveBeenCalledWith({ scope: 'all' });
  },
};

/** A failed download says so and lets the admin try again. */
export const DownloadFailed: Story = {
  play: async ({ canvasElement }) => {
    onDownload.mockImplementation(async () => 'error');
    const dialog = await open(canvasElement);
    await userEvent.click(dialog.getByRole('button', { name: 'Descargar CSV' }));
    await expect(await dialog.findByRole('alert')).toHaveTextContent(
      'No pudimos generar el archivo. Intenta de nuevo.',
    );
    await expect(dialog.getByRole('button', { name: 'Descargar CSV' })).toBeEnabled();
  },
};

/** The runners picked were removed meanwhile, so there is nothing to download. */
export const NothingLeft: Story = {
  play: async ({ canvasElement }) => {
    onDownload.mockImplementation(async () => 'empty');
    const dialog = await open(canvasElement);
    await userEvent.click(dialog.getByRole('button', { name: 'Descargar CSV' }));
    await expect(await dialog.findByRole('alert')).toHaveTextContent(
      'Ninguno de los corredores elegidos sigue inscrito.',
    );
  },
};

/** With no paid runner yet, the default choice has nothing to download. */
export const NoPaidRunners: Story = {
  args: { runners: runners.map((runner) => ({ ...runner, paid: false })) },
  play: async ({ canvasElement }) => {
    const dialog = await open(canvasElement);
    await expect(dialog.getByRole('radio', { name: /Solo pagados \(0\)/ })).toBeChecked();
    await expect(dialog.getByRole('button', { name: 'Descargar CSV' })).toBeDisabled();
  },
};

/** Extra options, such as the bib layout, go above the choice of runners. */
export const WithExtraOptions: Story = {
  args: {
    children: (
      <fieldset>
        <legend>Tamaño</legend>
      </fieldset>
    ),
  },
  play: async ({ canvasElement }) => {
    const dialog = await open(canvasElement);
    await expect(dialog.getByRole('group', { name: 'Tamaño' })).toBeVisible();
  },
};

/** The close button closes the dialog and returns to the button. */
export const Closing: Story = {
  play: async ({ canvasElement }) => {
    const dialog = await open(canvasElement);
    await userEvent.click(dialog.getByRole('button', { name: 'Cerrar' }));
    await waitFor(() => expect(within(document.body).queryByRole('dialog')).toBeNull());
    await expect(
      within(canvasElement).getByRole('button', { name: 'Exportar inscripciones' }),
    ).toHaveFocus();
  },
};
