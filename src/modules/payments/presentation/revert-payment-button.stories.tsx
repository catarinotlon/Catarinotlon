import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { getRouter } from '@storybook/nextjs-vite/navigation.mock';
import { expect, fn, userEvent, waitFor, within } from 'storybook/test';

import type { FormAction } from '@/shared/ui/form-state';

import { RevertPaymentButton } from './revert-payment-button';

const meta = {
  title: 'Payments/RevertPaymentButton',
  component: RevertPaymentButton,
  tags: ['autodocs'],
  args: {
    registrationId: 'reg-1',
    holderName: 'Sofía Ramírez',
    amountCents: 50000,
    runnerNames: ['Sofía Ramírez', 'Mateo Ramírez'],
    blockedByKit: false,
    action: fn<FormAction>(async () => ({ done: true })),
    settleAfterMs: 60_000,
  },
  parameters: { nextjs: { appDirectory: true } },
  beforeEach: () => {
    getRouter().push.mockClear();
    getRouter().refresh.mockClear();
  },
} satisfies Meta<typeof RevertPaymentButton>;

export default meta;
type Story = StoryObj<typeof meta>;

const page = () => within(document.body);

async function open(canvasElement: HTMLElement) {
  await userEvent.click(within(canvasElement).getByRole('button', { name: 'Revertir pago' }));
  return page().findByRole('dialog', { name: '¿Revertir el pago?' });
}

/** The button only opens the question; nothing changes until the admin confirms. */
export const AsksFirst: Story = {
  play: async ({ canvasElement, args }) => {
    const dialog = await open(canvasElement);
    const inDialog = within(dialog);

    await expect(dialog).toBeVisible();
    await expect(inDialog.getByText(/\$500\.00/)).toBeVisible();
    await expect(inDialog.getByText(/Sofía Ramírez y Mateo Ramírez/)).toBeVisible();
    await expect(inDialog.getByText('Sofía Ramírez, titular de la cuenta')).toBeVisible();
    await expect(inDialog.getByText('Los otros administradores')).toBeVisible();
    await expect(inDialog.getAllByRole('radio')).toHaveLength(4);
    await expect(args.action).not.toHaveBeenCalled();
  },
};

/** The reasons behave as radio buttons: one at a time, and one is required. */
export const ReasonIsRequired: Story = {
  play: async ({ canvasElement }) => {
    const inDialog = within(await open(canvasElement));
    const confirm = inDialog.getByRole('button', { name: 'Revertir pago' });

    await expect(confirm).toBeDisabled();
    await userEvent.click(inDialog.getByRole('radio', { name: 'El monto no coincide' }));
    await userEvent.click(
      inDialog.getByRole('radio', { name: 'El depósito no aparece en el banco' }),
    );

    await expect(inDialog.getByRole('radio', { name: 'El monto no coincide' })).not.toBeChecked();
    await expect(confirm).toBeEnabled();
  },
};

/** "Another reason" asks for the reason in words before it can be sent. */
export const AnotherReasonAsksForWords: Story = {
  play: async ({ canvasElement }) => {
    const inDialog = within(await open(canvasElement));
    const confirm = inDialog.getByRole('button', { name: 'Revertir pago' });

    await userEvent.click(inDialog.getByRole('radio', { name: 'Otro motivo' }));
    const written = inDialog.getByRole('textbox', { name: 'Escribe el motivo' });
    await expect(confirm).toBeDisabled();

    await userEvent.type(written, 'Pagó dos veces');
    await expect(confirm).toBeEnabled();
  },
};

/** Sends the registration, the chosen reason, and the password. */
export const SendsTheReversion: Story = {
  play: async ({ canvasElement, args }) => {
    const inDialog = within(await open(canvasElement));

    await userEvent.click(inDialog.getByRole('radio', { name: 'El monto no coincide' }));
    await userEvent.type(inDialog.getByLabelText('Confirma con tu contraseña'), 'secret-1');
    await userEvent.click(inDialog.getByRole('button', { name: 'Revertir pago' }));

    await waitFor(() => expect(args.action).toHaveBeenCalled());
    const data = (args.action as ReturnType<typeof fn>).mock.calls[0]?.[1] as FormData;
    await expect(Object.fromEntries(data)).toMatchObject({
      registrationId: 'reg-1',
      reason: 'amount',
      password: 'secret-1',
    });
  },
};

async function revert(canvasElement: HTMLElement) {
  const inDialog = within(await open(canvasElement));
  await userEvent.click(inDialog.getByRole('radio', { name: 'El monto no coincide' }));
  await userEvent.type(inDialog.getByLabelText('Confirma con tu contraseña'), 'secret-1');
  await userEvent.click(inDialog.getByRole('button', { name: 'Revertir pago' }));
  return page().findByRole('dialog', { name: 'Pago revertido' });
}

/** Once reverted, the red full-screen confirmation says who is pending again and who was told. */
export const ShowsReverted: Story = {
  play: async ({ canvasElement }) => {
    const done = await revert(canvasElement);

    await expect(done).toBeVisible();
    await expect(done).toHaveAccessibleDescription(
      'Sofía Ramírez y Mateo Ramírez vuelven a pago pendiente. Avisamos por correo a Sofía Ramírez y a los otros administradores.',
    );
    await expect(done.querySelector('[data-glyph="undo"]')).not.toBeNull();
    await expect(page().queryByRole('dialog', { name: '¿Revertir el pago?' })).toBeNull();
  },
};

/** One runner reads in the singular. */
export const ShowsRevertedForOne: Story = {
  args: { runnerNames: ['Sofía Ramírez'] },
  play: async ({ canvasElement }) => {
    await expect(await revert(canvasElement)).toHaveAccessibleDescription(
      'Sofía Ramírez vuelve a pago pendiente. Avisamos por correo a Sofía Ramírez y a los otros administradores.',
    );
  },
};

/** "See the registration" reloads the page in place, once. */
export const ContinueRefreshes: Story = {
  play: async ({ canvasElement }) => {
    const done = await revert(canvasElement);
    const button = within(done).getByRole('button', { name: 'Ver la inscripción' });
    await userEvent.click(button);
    await userEvent.click(button, { pointerEventsCheck: 0 });

    await expect(getRouter().refresh).toHaveBeenCalledTimes(1);
    await expect(getRouter().push).not.toHaveBeenCalled();
  },
};

/** Nobody has to press anything: the page reloads by itself after a pause. */
export const RefreshesByItself: Story = {
  args: { settleAfterMs: 20 },
  play: async ({ canvasElement }) => {
    await revert(canvasElement);
    await waitFor(() => expect(getRouter().refresh).toHaveBeenCalledTimes(1));
  },
};

/** A wrong password shows on its field and the dialog stays open. */
export const WrongPassword: Story = {
  args: {
    action: fn<FormAction>(async () => ({
      fieldErrors: { password: 'admin.revert.errors.wrong_password' },
    })),
  },
  play: async ({ canvasElement }) => {
    const dialog = await open(canvasElement);
    const inDialog = within(dialog);

    await userEvent.click(inDialog.getByRole('radio', { name: 'El monto no coincide' }));
    await userEvent.type(inDialog.getByLabelText('Confirma con tu contraseña'), 'nope');
    await userEvent.click(inDialog.getByRole('button', { name: 'Revertir pago' }));

    await expect(await inDialog.findByText('La contraseña no es correcta.')).toBeVisible();
    await expect(dialog).toBeVisible();
  },
};

/** While the server works, the button says so and cannot be pressed twice. */
export const Reverting: Story = {
  args: { action: fn<FormAction>(() => new Promise(() => {})) },
  play: async ({ canvasElement }) => {
    const inDialog = within(await open(canvasElement));

    await userEvent.click(inDialog.getByRole('radio', { name: 'El monto no coincide' }));
    await userEvent.type(inDialog.getByLabelText('Confirma con tu contraseña'), 'secret-1');
    await userEvent.click(inDialog.getByRole('button', { name: 'Revertir pago' }));

    const busy = await inDialog.findByRole('button', { name: /Revirtiendo/ });
    await expect(busy).toHaveAttribute('aria-busy', 'true');
  },
};

/** Cancel closes the question without sending anything. */
export const Cancel: Story = {
  play: async ({ canvasElement, args }) => {
    const dialog = await open(canvasElement);

    await userEvent.click(within(dialog).getByRole('button', { name: 'Cancelar' }));

    await waitFor(() => expect(dialog).not.toBeVisible());
    await expect(args.action).not.toHaveBeenCalled();
  },
};

/** A delivered kit blocks the reversion and says what to do first. */
export const BlockedByDeliveredKit: Story = {
  args: { blockedByKit: true },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(canvas.getByRole('button', { name: 'Revertir pago' })).toBeDisabled();
    await expect(
      canvas.getByText(
        'Para revertir el pago, primero deshaz la entrega del kit en Entrega de kits.',
      ),
    ).toBeVisible();
  },
};

/** The runners' and holder's names are masked in session recordings. */
export const HiddenFromRecordings: Story = {
  play: async ({ canvasElement }) => {
    const dialog = await open(canvasElement);

    await expect(dialog).toHaveAttribute('data-private');
  },
};
