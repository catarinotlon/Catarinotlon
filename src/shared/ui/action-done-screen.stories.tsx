import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect, fn, userEvent, within } from 'storybook/test';

import { ActionDoneScreen } from './action-done-screen';

const meta = {
  title: 'Shared/ActionDoneScreen',
  component: ActionDoneScreen,
  tags: ['autodocs'],
  args: {
    title: 'Corredor eliminado',
    body: 'Mateo Prueba ya no aparece en el panel ni en su cuenta.',
    continueLabel: 'Volver al panel',
    leavingLabel: 'Cargando el panel…',
    glyph: 'check',
    onContinue: fn(),
    leaving: false,
  },
} satisfies Meta<typeof ActionDoneScreen>;

export default meta;
type Story = StoryObj<typeof meta>;

const screen = (canvasElement: HTMLElement) =>
  within(canvasElement.ownerDocument.body).getByRole('dialog', { name: 'Corredor eliminado' });

/** A full-screen modal names what happened and what follows, with the focus on "Continue". */
export const Done: Story = {
  play: async ({ canvasElement }) => {
    const dialog = screen(canvasElement);
    await expect(dialog).toBeVisible();
    await expect(dialog).toHaveAccessibleDescription(
      'Mateo Prueba ya no aparece en el panel ni en su cuenta.',
    );
    await expect(within(dialog).getByRole('button', { name: 'Volver al panel' })).toHaveFocus();
  },
};

/** The screen is the brand red in both themes. */
export const BrandRed: Story = {
  play: async ({ canvasElement }) => {
    await expect(getComputedStyle(screen(canvasElement)).backgroundColor).toBe('rgb(212, 32, 22)');
  },
};

/** A check mark, for something that went through. */
export const Check: Story = {
  play: async ({ canvasElement }) => {
    await expect(screen(canvasElement).querySelector('[data-glyph="check"]')).not.toBeNull();
  },
};

/** A cross, for something removed. */
export const Cross: Story = {
  args: { glyph: 'cross' },
  play: async ({ canvasElement }) => {
    await expect(screen(canvasElement).querySelector('[data-glyph="cross"]')).not.toBeNull();
  },
};

/** An arrow turning back, for something undone. */
export const Undo: Story = {
  args: { glyph: 'undo', title: 'Pago revertido' },
  play: async ({ canvasElement }) => {
    const dialog = within(canvasElement.ownerDocument.body).getByRole('dialog', {
      name: 'Pago revertido',
    });
    await expect(dialog.querySelector('[data-glyph="undo"]')).not.toBeNull();
  },
};

/** Names are personal data, so recordings mask the text. */
export const HiddenFromRecordings: Story = {
  play: async ({ canvasElement }) => {
    await expect(screen(canvasElement)).toHaveAttribute('data-private');
  },
};

/** "Continue" moves on. */
export const Continue: Story = {
  play: async ({ args, canvasElement }) => {
    await userEvent.click(
      within(screen(canvasElement)).getByRole('button', { name: 'Volver al panel' }),
    );
    await expect(args.onContinue).toHaveBeenCalledTimes(1);
  },
};

/** Escape moves on too, instead of leaving the admin behind the screen. */
export const Escape: Story = {
  play: async ({ args, canvasElement }) => {
    await userEvent.keyboard('{Escape}');
    await expect(args.onContinue).toHaveBeenCalledTimes(1);
    await expect(screen(canvasElement)).toBeVisible();
  },
};

/** While the next page loads, the button spins and says so. */
export const Leaving: Story = {
  args: { leaving: true },
  play: async ({ canvasElement }) => {
    const button = within(screen(canvasElement)).getByRole('button', {
      name: 'Cargando el panel…',
    });
    await expect(button).toHaveAttribute('aria-busy', 'true');
    await expect(button).toBeDisabled();
  },
};
