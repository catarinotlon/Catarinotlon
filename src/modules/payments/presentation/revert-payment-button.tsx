'use client';

import { useFormatter, useLocale, useTranslations } from 'next-intl';
import { useEffect, useId, useRef, useState, useSyncExternalStore } from 'react';
import { createPortal } from 'react-dom';

import { formatMoney } from '@/i18n/money';
import { useRouter } from '@/i18n/navigation';
import { ActionDoneScreen } from '@/shared/ui/action-done-screen';
import { Button } from '@/shared/ui/button';
import { FormAlert, TextAreaField, TextField } from '@/shared/ui/form-fields';
import type { FormAction } from '@/shared/ui/form-state';
import { useActionDone, DEFAULT_SETTLE_MS } from '@/shared/ui/use-action-done';
import { useStickyForm } from '@/shared/ui/use-sticky-form';

const REASONS = ['deposit', 'amount', 'account', 'other'] as const;
type Reason = (typeof REASONS)[number];

const subscribeToNothing = () => () => {};

/** Props of {@link RevertPaymentButton}. */
export interface RevertPaymentButtonProps {
  /** The registration whose confirmed payment is reverted. */
  registrationId: string;
  /** The account holder, who gets the email. */
  holderName: string;
  /** The payment's amount, in cents. */
  amountCents: number;
  /** Every runner the payment covers; all of them go back to pending payment. */
  runnerNames: readonly string[];
  /** Whether a kit the payment covers was delivered, which blocks the reversion. */
  blockedByKit: boolean;
  /** Reverts the payment from the submitted form. */
  action: FormAction;
  /** How long the confirmation shows before the page reloads, in milliseconds. */
  settleAfterMs?: number;
}

/**
 * Reverts a confirmed payment, after asking why and for the admin's password.
 *
 * @remarks
 * The button only opens a modal question: what happens to the runners, who
 * gets the email, one required reason (radio buttons, with "another reason"
 * asking for words), and the password. Nothing changes until the admin
 * confirms. A delivered kit disables the button and says what to do first.
 * Once reverted, the red full-screen confirmation says who is pending again
 * and who was emailed, then the page reloads in place. The names are masked
 * in recordings.
 *
 * @param props - The payment's facts and the action.
 * @returns The button, its note, and the dialog.
 */
export function RevertPaymentButton({
  registrationId,
  holderName,
  amountCents,
  runnerNames,
  blockedByKit,
  action,
  settleAfterMs = DEFAULT_SETTLE_MS,
}: RevertPaymentButtonProps) {
  const t = useTranslations('admin.revert');
  const busy = useTranslations('busy');
  const root = useTranslations();
  const locale = useLocale();
  const format = useFormatter();
  const titleId = useId();
  const dialog = useRef<HTMLDialogElement>(null);
  const [reason, setReason] = useState<Reason | null>(null);
  const [otherReason, setOtherReason] = useState('');
  const { state, formAction, onSubmit, pending } = useStickyForm(action);
  const router = useRouter();
  const trigger = useRef<HTMLDivElement>(null);
  const done = useActionDone(() => router.refresh(), settleAfterMs);
  const { show } = done;

  const mounted = useSyncExternalStore(
    subscribeToNothing,
    () => true,
    () => false,
  );
  useEffect(() => {
    if (!state.done) return;
    dialog.current?.close();
    show(trigger.current);
  }, [state, show]);

  const ready = reason !== null && (reason !== 'other' || otherReason.trim().length > 0);
  const error = (field: string) => {
    const key = state.fieldErrors?.[field];
    return key ? root(key as never) : undefined;
  };

  const question = (
    <dialog
      ref={dialog}
      aria-labelledby={titleId}
      data-private
      className="m-auto w-[min(100%-2rem,32rem)] rounded-2xl border border-border bg-surface p-0 text-foreground backdrop:bg-ink/60"
    >
      <form
        action={formAction}
        onSubmit={onSubmit}
        noValidate
        className="flex flex-col gap-4 p-6 md:p-7"
      >
        <input type="hidden" name="registrationId" value={registrationId} />
        <h2 id={titleId} className="m-0 font-heading text-3xl">
          {t('title')}
        </h2>
        <p className="m-0">
          {t('body', {
            amount: formatMoney(amountCents, locale),
            names: format.list(runnerNames, { type: 'conjunction' }),
          })}
        </p>

        <fieldset className="m-0 flex flex-col gap-2 border-0 p-0">
          <legend className="mb-2 p-0 font-semibold">{t('reasonLegend')}</legend>
          <div className="flex flex-wrap gap-2">
            {REASONS.map((option) => (
              <label
                key={option}
                className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full border-2 border-border px-3 text-sm font-semibold has-checked:border-primary has-checked:bg-muted"
              >
                <input
                  type="radio"
                  name="reason"
                  value={option}
                  checked={reason === option}
                  onChange={() => setReason(option)}
                  className="size-4 accent-primary"
                />
                {t(`reasons.${option}`)}
              </label>
            ))}
          </div>
          {error('reason') && (
            <p className="m-0 text-sm font-semibold text-primary-text">{error('reason')}</p>
          )}
        </fieldset>

        {reason === 'other' && (
          <TextAreaField
            label={t('otherReason')}
            name="otherReason"
            rows={3}
            value={otherReason}
            onChange={(event) => setOtherReason(event.target.value)}
            placeholder={t('otherReasonPlaceholder')}
            error={error('otherReason')}
          />
        )}

        <div className="flex flex-col gap-1 rounded-lg bg-muted p-3 text-sm">
          <p className="m-0 font-bold">{t('notifyTitle')}</p>
          <ul className="m-0 flex list-none flex-col gap-1 p-0">
            <li>{t('notifyHolder', { name: holderName })}</li>
            <li>{t('notifyAdmins')}</li>
          </ul>
        </div>

        <TextField
          label={t('password')}
          name="password"
          type="password"
          autoComplete="current-password"
          error={error('password')}
        />

        {state.formError && <FormAlert>{root(state.formError as never)}</FormAlert>}

        <div className="flex flex-wrap justify-end gap-3">
          <Button variant="outline" disabled={pending} onClick={() => dialog.current?.close()}>
            {t('cancel')}
          </Button>
          <Button
            type="submit"
            variant="primary"
            disabled={!ready}
            pending={pending}
            pendingLabel={busy('reverting')}
          >
            {t('confirm')}
          </Button>
        </div>
      </form>
    </dialog>
  );

  return (
    <div ref={trigger} className="flex flex-col items-end gap-1">
      <Button
        variant="outline"
        disabled={blockedByKit}
        className="min-h-11 border-primary-text text-primary-text disabled:border-border disabled:text-muted-foreground"
        onClick={() => dialog.current?.showModal()}
      >
        {t('button')}
      </Button>
      {blockedByKit && (
        <p className="m-0 max-w-xs text-right text-sm text-muted-foreground">{t('blockedByKit')}</p>
      )}
      {mounted && createPortal(question, document.body)}
      {done.shown && (
        <ActionDoneScreen
          title={t('doneTitle')}
          body={t('doneBody', {
            names: format.list(runnerNames, { type: 'conjunction' }),
            count: runnerNames.length,
            holder: holderName,
          })}
          continueLabel={t('doneContinue')}
          leavingLabel={busy('loadingRegistration')}
          glyph="undo"
          onContinue={done.moveOn}
          leaving={done.leaving}
          {...done.shown}
        />
      )}
    </div>
  );
}
