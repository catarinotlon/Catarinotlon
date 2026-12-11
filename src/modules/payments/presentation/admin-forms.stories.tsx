import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect, fn, userEvent, waitFor, within } from 'storybook/test';

import { EMPTY_SETTINGS } from '@/modules/event';
import type { FormAction } from '@/shared/ui/form-state';
import { blockCamera, filmQrCode } from '@/test/fake-camera';

import { AdminRegistrationForm } from './admin-registration-form';
import { EventSettingsForm } from './event-settings-form';
import { TicketScanner } from './ticket-scanner';

const meta = { title: 'Payments/AdminForms', tags: ['autodocs'] } satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

const save = fn<FormAction>(async () => ({ done: true }));

const existing = {
  id: 'reg-1',
  runnerName: 'Sofía Ramírez',
  distance: '5K' as const,
  shirtSize: 'Size A',
  shirtName: 'SOFI',
};

/** Editing shows the account, the payment, the kit, and a live shirt. */
export const EditSummary: Story = {
  render: () => (
    <AdminRegistrationForm
      mode="edit"
      action={save}
      shirtSizes={['Size A']}
      initial={existing}
      summary={{
        account: 'Sofía Ramírez · sofia@example.test',
        paymentState: 'paid',
        kitDelivered: true,
        bibNumber: '48213',
      }}
    />
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText('Sofía Ramírez · sofia@example.test')).toBeVisible();
    await expect(canvas.getByText('Pagado')).toBeVisible();
    await expect(canvas.getByText('Entregado')).toBeVisible();
    await expect(canvas.getByText('48213')).toBeVisible();
    const name = canvas.getByLabelText('Nombre para la playera');
    await userEvent.clear(name);
    await userEvent.type(name, 'NUEVA');
    await expect(canvas.getByRole('figure')).toHaveTextContent('NUEVA');
  },
};

/** A paid runner offers to revert the payment next to its state, and nowhere else. */
export const EditOffersRevert: Story = {
  render: () => (
    <AdminRegistrationForm
      mode="edit"
      action={save}
      shirtSizes={['Size A']}
      initial={existing}
      summary={{
        account: 'Sofía Ramírez · sofia@example.test',
        paymentState: 'paid',
        kitDelivered: false,
        bibNumber: '48213',
        revert: {
          holderName: 'Sofía Ramírez',
          amountCents: 50000,
          runnerNames: ['Sofía Ramírez'],
          blockedByKit: false,
        },
      }}
      revertAction={save}
    />
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const paymentRow = canvas.getByText('Pago').closest('div') as HTMLElement;

    await expect(within(paymentRow).getByRole('button', { name: 'Revertir pago' })).toBeVisible();
    await expect(within(paymentRow).getByText('Pagado')).toBeVisible();
  },
};

/** After a reversion, the runner is pending again and the reason stays in view. */
export const EditShowsRevertReason: Story = {
  render: () => (
    <AdminRegistrationForm
      mode="edit"
      action={save}
      shirtSizes={['Size A']}
      initial={existing}
      summary={{
        account: 'Sofía Ramírez · sofia@example.test',
        paymentState: 'pending',
        kitDelivered: false,
        bibNumber: '48213',
        revertReason: 'El depósito no aparece en el banco',
      }}
      revertAction={save}
    />
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(canvas.getByText('Motivo de la reversión')).toBeVisible();
    await expect(canvas.getByText('El depósito no aparece en el banco')).toBeVisible();
    await expect(canvas.queryByRole('button', { name: 'Revertir pago' })).toBeNull();
  },
};

/** A new registration says its number is assigned on save. */
export const NewSummary: Story = {
  render: () => <AdminRegistrationForm mode="new" action={save} shirtSizes={['Size A']} />,
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByText('Se asigna al guardar')).toBeVisible();
  },
};

/** Editing prefills the runner and offers no payment checkbox. */
export const EditRegistration: Story = {
  render: () => (
    <AdminRegistrationForm
      mode="edit"
      action={save}
      shirtSizes={['Size A', 'Size B']}
      initial={existing}
    />
  ),
  play: async ({ canvasElement }) => {
    save.mockClear();
    const canvas = within(canvasElement);
    await expect(canvas.getByLabelText('Nombre completo del corredor')).toHaveValue(
      'Sofía Ramírez',
    );
    await expect(canvas.getByLabelText('Talla de playera')).toHaveValue('Size A');
    await expect(canvas.queryByRole('checkbox')).toBeNull();
    await userEvent.selectOptions(canvas.getByLabelText('Talla de playera'), 'Size B');
    await userEvent.click(canvas.getByRole('button', { name: 'Guardar cambios' }));
    await waitFor(() => expect(save).toHaveBeenCalled());
    const data = save.mock.calls[0]?.[1] as FormData;
    await expect(data.get('registrationId')).toBe('reg-1');
    await expect(data.get('shirtSize')).toBe('Size B');
    await expect(await canvas.findByRole('status')).toHaveTextContent('Guardamos los cambios.');
  },
};

/** A size no longer on offer stays selectable, so an edit does not lose it. */
export const EditKeepsRetiredSize: Story = {
  render: () => (
    <AdminRegistrationForm
      mode="edit"
      action={save}
      shirtSizes={['Size B']}
      initial={{ ...existing, shirtSize: 'Retired size' }}
    />
  ),
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByLabelText('Talla de playera')).toHaveValue(
      'Retired size',
    );
  },
};

/** A manual registration asks for contact data and the payment flag. */
export const NewRegistration: Story = {
  render: () => <AdminRegistrationForm mode="new" action={save} shirtSizes={['Size A']} />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByLabelText('Correo (para enviarle su boleto)')).toBeVisible();
    await expect(canvas.getByLabelText('Teléfono')).toBeVisible();
    await expect(canvas.getByRole('checkbox', { name: /Ya recibí el pago/ })).not.toBeChecked();
    await expect(canvas.getByRole('button', { name: 'Inscribir corredor' })).toBeVisible();
  },
};

const settingsAction = fn<FormAction>(async () => ({ done: true }));

/** With nothing set, it says payment is closed and lists what is missing. */
export const SettingsEmpty: Story = {
  render: () => (
    <EventSettingsForm
      values={EMPTY_SETTINGS}
      missing={['feeCents', 'bank']}
      action={settingsAction}
      history={[]}
      adminHasPassword
    />
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText('El pago todavía no está abierto')).toBeVisible();
    await expect(canvas.getByText('Falta capturar: Precio, Datos de pago')).toBeVisible();
    await expect(canvas.getAllByText('Sin capturar')).toHaveLength(3);
    await expect(canvas.getByText('Todavía no hay cambios.')).toBeVisible();
  },
};

/** Each section saves on its own and names itself to the server. */
export const SettingsSavesSection: Story = {
  render: () => (
    <EventSettingsForm
      values={EMPTY_SETTINGS}
      missing={[]}
      action={settingsAction}
      history={[]}
      adminHasPassword
    />
  ),
  play: async ({ canvasElement }) => {
    settingsAction.mockClear();
    const canvas = within(canvasElement);
    await userEvent.type(canvas.getByLabelText('Precio (igual para 3K y 5K)'), '350');
    await userEvent.type(canvas.getByLabelText('Tallas disponibles'), 'Size A, Size B');
    await userEvent.click(canvas.getByRole('button', { name: 'Guardar inscripción' }));
    await waitFor(() => expect(settingsAction).toHaveBeenCalled());
    const data = settingsAction.mock.calls[0]?.[1] as FormData;
    await expect(data.get('section')).toBe('registration');
    await expect(data.get('fee')).toBe('350');
  },
};

/** Changing the bank data asks for the admin's password. */
export const SettingsBankNeedsPassword: Story = {
  render: () => (
    <EventSettingsForm
      values={EMPTY_SETTINGS}
      missing={[]}
      action={settingsAction}
      history={[]}
      adminHasPassword
    />
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.queryByLabelText('Tu contraseña, para confirmar el cambio')).toBeNull();
    await userEvent.click(canvas.getByRole('button', { name: 'Capturar datos de pago' }));
    await expect(canvas.getByLabelText('Tu contraseña, para confirmar el cambio')).toHaveAttribute(
      'type',
      'password',
    );
  },
};

/** An admin who signs in with Google has no password yet, so it explains how to create one. */
export const SettingsBankGoogleAdmin: Story = {
  render: () => (
    <EventSettingsForm
      values={EMPTY_SETTINGS}
      missing={[]}
      action={settingsAction}
      history={[]}
      adminHasPassword={false}
    />
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('button', { name: 'Capturar datos de pago' }));
    await expect(canvas.queryByLabelText('Tu contraseña, para confirmar el cambio')).toBeNull();
    await expect(canvas.getByText(/Entraste con Google/)).toBeVisible();
    await expect(canvas.getByRole('link', { name: 'Crear mi contraseña' })).toHaveAttribute(
      'href',
      '/es/olvide-mi-contrasena',
    );
    await expect(canvas.queryByRole('button', { name: 'Guardar datos de pago' })).toBeNull();
  },
};

/** The history shows what changed, who changed it, and when. */
export const SettingsHistory: Story = {
  render: () => (
    <EventSettingsForm
      values={EMPTY_SETTINGS}
      missing={[]}
      action={settingsAction}
      history={[
        {
          id: 'v1',
          changedFields: ['feeCents', 'venue'],
          changedBy: 'Admin One',
          createdAt: new Date('2026-01-15T18:00:00.000Z'),
        },
      ]}
      adminHasPassword
    />
  ),
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByText(/Admin One: Precio, Sede/)).toBeVisible();
    await expect(within(canvasElement).getByText(/12:00\sp\.\sm\./)).toBeVisible();
  },
};

const TICKET_ID = '3f2b8c1e-7a4d-4e9f-b6c2-1d5a9e8f0b37';
const acceptCode = fn(() => 'accepted' as const);

/** Browsers without a native barcode detector (Safari, Firefox) still read the ticket. */
export const ScanWithoutNativeDetector: Story = {
  beforeEach: () => {
    acceptCode.mockClear();
    return filmQrCode(TICKET_ID, { withoutNativeDetector: true });
  },
  render: () => <TicketScanner onCode={acceptCode} />,
  play: async ({ canvasElement }) => {
    await userEvent.click(within(canvasElement).getByRole('button', { name: 'Escanear boleto' }));
    await waitFor(() => expect(acceptCode).toHaveBeenCalledWith(TICKET_ID), { timeout: 5000 });
  },
};

/** After a read the camera stays on, ready for the next runner. */
export const ScannerStaysOn: Story = {
  beforeEach: () => {
    acceptCode.mockClear();
    return filmQrCode(TICKET_ID);
  },
  render: () => <TicketScanner onCode={acceptCode} />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('button', { name: 'Escanear boleto' }));
    await waitFor(() => expect(acceptCode).toHaveBeenCalled(), { timeout: 5000 });
    await expect(await canvas.findByText('Boleto leído')).toBeVisible();
    await expect(canvas.getByRole('button', { name: 'Detener cámara' })).toBeVisible();
  },
};

const ignoreCode = fn(() => 'accepted' as const);

/** While paused (a result is open), the scanner reads nothing. */
export const ScannerPaused: Story = {
  beforeEach: () => {
    ignoreCode.mockClear();
    return filmQrCode(TICKET_ID);
  },
  render: () => <TicketScanner onCode={ignoreCode} paused />,
  play: async ({ canvasElement }) => {
    await userEvent.click(within(canvasElement).getByRole('button', { name: 'Escanear boleto' }));
    await new Promise((resolve) => setTimeout(resolve, 1500));
    await expect(ignoreCode).not.toHaveBeenCalled();
  },
};

/** When the camera cannot be opened, it says so and points to the search. */
export const ScannerCameraBlocked: Story = {
  beforeEach: blockCamera,
  render: () => <TicketScanner onCode={acceptCode} />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('button', { name: 'Escanear boleto' }));
    await expect(
      await canvas.findByText(
        'No pudimos abrir la cámara. Revisa el permiso de cámara del navegador o busca por nombre o número.',
      ),
    ).toBeVisible();
  },
};

/** Kit pickup details take several lines. */
export const SettingsKitTextArea: Story = {
  render: () => (
    <EventSettingsForm
      values={EMPTY_SETTINGS}
      missing={[]}
      action={settingsAction}
      history={[]}
      adminHasPassword
    />
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByLabelText('Entrega de kits (español)').tagName).toBe('TEXTAREA');
    await expect(canvas.getByLabelText('Entrega de kits (inglés)').tagName).toBe('TEXTAREA');
  },
};

async function expectBusy(button: HTMLElement) {
  await expect(button).toHaveAttribute('aria-busy', 'true');
  await expect(button).toBeDisabled();
}

const hang: FormAction = () => new Promise(() => {});

/** Registering someone by hand shows that it is working. */
export const AdminSavePending: Story = {
  render: () => <AdminRegistrationForm mode="new" action={hang} shirtSizes={['Size A']} />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('button', { name: 'Inscribir corredor' }));
    await expectBusy(await canvas.findByRole('button', { name: 'Guardando…' }));
  },
};

/** Saving a settings section shows that it is working. */
export const SettingsSavePending: Story = {
  render: () => (
    <EventSettingsForm
      values={EMPTY_SETTINGS}
      missing={[]}
      action={hang}
      history={[]}
      adminHasPassword
    />
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('button', { name: 'Guardar evento' }));
    await expectBusy(await canvas.findByRole('button', { name: 'Guardando…' }));
  },
};

/** The scanner’s camera view never appears in a session recording. */
export const ScannerHiddenFromRecordings: Story = {
  render: () => <TicketScanner onCode={acceptCode} />,
  play: async ({ canvasElement }) => {
    const button = within(canvasElement).getByRole('button', { name: 'Escanear boleto' });
    await expect(button.closest('.ph-no-capture')).not.toBeNull();
  },
};
