'use client';

import { useTranslations } from 'next-intl';

import { ActionDoneScreen, type ScreenPoint } from '@/shared/ui/action-done-screen';

export type { ScreenPoint } from '@/shared/ui/action-done-screen';

/** Props of {@link ReceiptReceivedScreen}. */
export interface ReceiptReceivedScreenProps {
  /** Moves on to the next page. Called by "Continue" and by Escape. */
  onContinue: () => void;
  /** Set while the next page loads. */
  leaving: boolean;
  /** Where the red grows from, usually the submit button. Defaults to the bottom centre. */
  origin?: ScreenPoint;
}

/**
 * The full-screen, brand-red confirmation shown once a transfer receipt is recorded.
 *
 * @remarks
 * A modal `<dialog>`: the red grows in a circle from `origin`, the title rises, a ring
 * and a check mark draw themselves, and black and white dots (the ladybug's spots)
 * float up between the medal ribbon's dotted bands. It says the receipt is being
 * validated, never that the payment is confirmed: only an admin confirms it. It looks
 * the same in both themes. With reduced motion it appears at once, without animation.
 *
 * @param props - What "Continue" does, whether the next page is loading, and the origin.
 * @returns The dialog.
 */
export function ReceiptReceivedScreen({ onContinue, leaving, origin }: ReceiptReceivedScreenProps) {
  const t = useTranslations('payment');
  const busy = useTranslations('busy');
  return (
    <ActionDoneScreen
      title={t('receivedTitle')}
      body={t('receivedBody')}
      continueLabel={t('receivedContinue')}
      leavingLabel={busy('loadingAccount')}
      glyph="check"
      onContinue={onContinue}
      leaving={leaving}
      {...(origin ? { origin } : {})}
    />
  );
}
