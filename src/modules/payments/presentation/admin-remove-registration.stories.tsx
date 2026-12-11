import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { getRouter } from '@storybook/nextjs-vite/navigation.mock';
import { expect, fn, userEvent, waitFor, within } from 'storybook/test';

import type { FormAction } from '@/shared/ui/form-state';

import { AdminRemoveRegistration } from './admin-remove-registration';

const meta = {
  title: 'Payments/AdminRemoveRegistration',
  component: AdminRemoveRegistration,
  tags: ['autodocs'],
  args: {
    registrationId: 'reg-2',
    runnerName: 'Mateo Prueba',
    adminHasPassword: true,
    action: fn<FormAction>(async () => ({})),
    settleAfterMs: 60_000,
  },
  parameters: { nextjs: { appDirectory: true } },
  beforeEach: () => {
    getRouter().push.mockClear();
    getRouter().refresh.mockClear();
  },
  decorators: [
    (Story) => (
      <div className="max-w-xl">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof AdminRemoveRegistration>;

export default meta;
type Story = StoryObj<typeof meta>;

const PASSWORD_LABEL = 'Tu contraseña, para confirmar';

async function askToRemove(canvasElement: HTMLElement) {
  const canvas = within(canvasElement);
  await userEvent.click(canvas.getByRole('button', { name: 'Eliminar a Mateo Prueba' }));
  return canvas;
}

/** Explains that only an unpaid runner can be removed. Nothing is asked or sent yet. */
export const Default: Story = {
  play: async ({ args, canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole('heading', { name: 'Eliminar corredor' })).toBeVisible();
    await expect(canvas.getByText(/todavía no ha pagado/)).toBeVisible();
    await expect(canvas.queryByLabelText(PASSWORD_LABEL)).toBeNull();
    await expect(args.action).not.toHaveBeenCalled();
  },
};

/** It reads as a danger zone: a labeled region with a red frame and a red button. */
export const DangerZone: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const zone = canvas.getByRole('region', { name: 'Eliminar corredor' });
    await expect(within(zone).getByText('Zona de peligro')).toBeVisible();

    const probe = document.createElement('span');
    probe.className = 'text-primary-text';
    canvasElement.append(probe);
    const red = getComputedStyle(probe).color;
    probe.remove();

    await expect(getComputedStyle(zone).borderColor).toBe(red);
    const button = within(zone).getByRole('button', { name: 'Eliminar a Mateo Prueba' });
    await expect(getComputedStyle(button).color).toBe(red);
  },
};

/** The first press asks for the admin's password, with the focus on it. */
export const AsksForPassword: Story = {
  play: async ({ args, canvasElement }) => {
    const canvas = await askToRemove(canvasElement);

    await expect(canvas.getByText('¿Eliminar a Mateo Prueba?')).toBeVisible();
    const password = canvas.getByLabelText(PASSWORD_LABEL);
    await expect(password).toHaveAttribute('type', 'password');
    await expect(password).toHaveAttribute('autocomplete', 'current-password');
    await expect(password).toHaveFocus();
    await expect(args.action).not.toHaveBeenCalled();
  },
};

/** Cancelling closes the question and puts the focus back on the button. */
export const Cancels: Story = {
  play: async ({ args, canvasElement }) => {
    const canvas = await askToRemove(canvasElement);
    await userEvent.click(canvas.getByRole('button', { name: 'Cancelar' }));

    await expect(canvas.getByRole('button', { name: 'Eliminar a Mateo Prueba' })).toHaveFocus();
    await expect(canvas.queryByLabelText(PASSWORD_LABEL)).toBeNull();
    await expect(args.action).not.toHaveBeenCalled();
  },
};

/** Confirming sends the runner and the admin's password. */
export const Removes: Story = {
  play: async ({ args, canvasElement }) => {
    const canvas = await askToRemove(canvasElement);
    await userEvent.type(canvas.getByLabelText(PASSWORD_LABEL), 'my password');
    await userEvent.click(canvas.getByRole('button', { name: 'Sí, eliminar' }));

    await waitFor(() => expect(args.action).toHaveBeenCalledTimes(1));
    const data = lastFormData(args.action);
    await expect(data.get('registrationId')).toBe('reg-2');
    await expect(data.get('password')).toBe('my password');
  },
};

async function removeFor(canvasElement: HTMLElement) {
  const canvas = await askToRemove(canvasElement);
  await userEvent.type(canvas.getByLabelText(PASSWORD_LABEL), 'my password');
  await userEvent.click(canvas.getByRole('button', { name: 'Sí, eliminar' }));
  return within(canvasElement.ownerDocument.body).findByRole('dialog', {
    name: 'Corredor eliminado',
  });
}

/** Once removed, the red full-screen confirmation names the runner, with a cross. */
export const ShowsRemoved: Story = {
  args: { action: fn<FormAction>(async () => ({ done: true })) },
  play: async ({ canvasElement }) => {
    const done = await removeFor(canvasElement);

    await expect(done).toBeVisible();
    await expect(done).toHaveAccessibleDescription(
      'Mateo Prueba ya no aparece en el panel ni en su cuenta.',
    );
    await expect(done.querySelector('[data-glyph="cross"]')).not.toBeNull();
  },
};

/** "Back to the panel" opens the registrations list, once. */
export const ContinueGoesToPanel: Story = {
  args: { action: fn<FormAction>(async () => ({ done: true })) },
  play: async ({ canvasElement }) => {
    const done = await removeFor(canvasElement);
    const button = within(done).getByRole('button', { name: 'Volver al panel' });
    await userEvent.click(button);
    await userEvent.click(button, { pointerEventsCheck: 0 });

    await expect(getRouter().push).toHaveBeenCalledTimes(1);
    await expect(getRouter().push).toHaveBeenCalledWith('/es/admin');
  },
};

/** Nobody has to press anything: the panel opens by itself after a pause. */
export const GoesToPanelByItself: Story = {
  args: { action: fn<FormAction>(async () => ({ done: true })), settleAfterMs: 20 },
  play: async ({ canvasElement }) => {
    await removeFor(canvasElement);
    await waitFor(() => expect(getRouter().push).toHaveBeenCalledWith('/es/admin'));
  },
};

/** A wrong password is explained on the field, and the question stays open. */
export const WrongPassword: Story = {
  args: {
    action: fn<FormAction>(async () => ({
      fieldErrors: { password: 'admin.remove.errors.wrong_password' },
    })),
  },
  play: async ({ canvasElement }) => {
    const canvas = await askToRemove(canvasElement);
    await userEvent.type(canvas.getByLabelText(PASSWORD_LABEL), 'nope');
    await userEvent.click(canvas.getByRole('button', { name: 'Sí, eliminar' }));

    await expect(await canvas.findByText('La contraseña no es correcta.')).toBeVisible();
    await expect(canvas.getByLabelText(PASSWORD_LABEL)).toHaveAttribute('aria-invalid', 'true');
  },
};

/** A runner whose receipt arrived meanwhile stays; the reason shows. */
export const NotRemovable: Story = {
  args: {
    action: fn<FormAction>(async () => ({ formError: 'admin.remove.errors.not_removable' })),
  },
  play: async ({ canvasElement }) => {
    const canvas = await askToRemove(canvasElement);
    await userEvent.type(canvas.getByLabelText(PASSWORD_LABEL), 'my password');
    await userEvent.click(canvas.getByRole('button', { name: 'Sí, eliminar' }));

    await expect(await canvas.findByRole('alert')).toHaveTextContent(
      'Este corredor ya no se puede eliminar',
    );
  },
};

/** An admin who signs in with Google has no password yet, so it explains how to create one. */
export const GoogleAdmin: Story = {
  args: { adminHasPassword: false },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.queryByRole('button', { name: 'Eliminar a Mateo Prueba' })).toBeNull();
    await expect(canvas.getByText(/Entraste con Google/)).toBeVisible();
    await expect(canvas.getByRole('link', { name: 'Crear mi contraseña' })).toHaveAttribute(
      'href',
      '/es/olvide-mi-contrasena',
    );
  },
};

/** The runner's name is personal data, so recordings mask it. */
export const HiddenFromRecordings: Story = {
  play: async ({ canvasElement }) => {
    const canvas = await askToRemove(canvasElement);
    await expect(
      canvas.getByText('¿Eliminar a Mateo Prueba?').closest('[data-private]'),
    ).not.toBeNull();
  },
};

/**
 * While the server works, the button says so and cannot be pressed twice. It stays last: its
 * action never settles, and React would hold any later story's action behind it.
 */
export const Pending: Story = {
  args: { action: fn<FormAction>(() => new Promise(() => {})) },
  play: async ({ canvasElement }) => {
    const canvas = await askToRemove(canvasElement);
    await userEvent.type(canvas.getByLabelText(PASSWORD_LABEL), 'my password');
    await userEvent.click(canvas.getByRole('button', { name: 'Sí, eliminar' }));

    const button = await canvas.findByRole('button', { name: 'Eliminando…' });
    await expect(button).toHaveAttribute('aria-busy', 'true');
    await expect(button).toBeDisabled();
  },
};

function lastFormData(action: unknown): FormData {
  const calls = (action as { mock: { calls: unknown[][] } }).mock.calls;
  return calls.at(-1)?.[1] as FormData;
}
