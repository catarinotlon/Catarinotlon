'use client';

import { useTranslations } from 'next-intl';
import { useEffect, useId, useRef, useState } from 'react';

import { Link, useRouter } from '@/i18n/navigation';
import { ActionDoneScreen } from '@/shared/ui/action-done-screen';
import { Button } from '@/shared/ui/button';
import { FormAlert, TextField } from '@/shared/ui/form-fields';
import type { FormAction } from '@/shared/ui/form-state';
import { DEFAULT_SETTLE_MS, useActionDone } from '@/shared/ui/use-action-done';
import { useStickyForm } from '@/shared/ui/use-sticky-form';

/** Props of {@link AdminRemoveRegistration}. */
export interface AdminRemoveRegistrationProps {
  /** The registration's UUID. */
  registrationId: string;
  /** The runner's full name, shown in the question and the button's label. */
  runnerName: string;
  /** Whether the signed-in admin has a password to confirm the removal with. */
  adminHasPassword: boolean;
  /** Removes the runner in the submitted `registrationId`, checking the submitted `password`. */
  action: FormAction;
  /** How long the confirmation shows before the panel opens, in milliseconds. */
  settleAfterMs?: number;
}

/**
 * Lets an admin remove a runner who has not paid, locked behind the admin's password.
 *
 * @remarks
 * The first press only opens the question, which asks for the admin's password;
 * the runner is removed only after confirming with it. Only render it for a
 * runner still waiting for payment: the server refuses any other. An admin who
 * signs in with Google has no password yet, so it explains how to create one
 * instead. Once removed, the red full-screen confirmation names the runner and
 * then opens the registrations list. The runner's name is masked in recordings.
 *
 * @param props - The runner, whether the admin has a password, and the action.
 * @returns The removal card.
 */
export function AdminRemoveRegistration({
  registrationId,
  runnerName,
  adminHasPassword,
  action,
  settleAfterMs = DEFAULT_SETTLE_MS,
}: AdminRemoveRegistrationProps) {
  const t = useTranslations('admin.remove');
  const busy = useTranslations('busy');
  const root = useTranslations();
  const { state, formAction, onSubmit, pending } = useStickyForm(action);
  const router = useRouter();
  const done = useActionDone(() => router.push('/admin'), settleAfterMs);
  const { show } = done;
  const [confirming, setConfirming] = useState(false);
  const opened = useRef(false);
  const wrapper = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!opened.current) return;
    const target = confirming ? 'input[type="password"]' : 'button';
    wrapper.current?.querySelector<HTMLElement>(target)?.focus();
  }, [confirming]);

  useEffect(() => {
    if (state.done) show(wrapper.current);
  }, [state, show]);

  const passwordError = state.fieldErrors?.password;
  const headingId = useId();

  return (
    <section
      aria-labelledby={headingId}
      className="flex flex-col gap-4 rounded-2xl border-2 border-primary-text bg-surface p-5 md:p-8"
    >
      <div className="flex flex-col gap-1">
        <p className="m-0 inline-flex items-center gap-2 font-display font-bold tracking-widest text-primary-text uppercase">
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            className="size-5 shrink-0"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.25"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M12 3.5 2.5 20h19L12 3.5Z" />
            <path d="M12 10v4.5M12 17.5v.01" />
          </svg>
          {t('dangerZone')}
        </p>
        <h2 id={headingId} className="m-0 font-display text-2xl font-bold uppercase">
          {t('heading')}
        </h2>
      </div>
      <div
        ref={wrapper}
        data-private
        className={
          confirming
            ? 'flex flex-col gap-4'
            : 'flex flex-col gap-4 md:flex-row md:items-center md:justify-between md:gap-8'
        }
      >
        <p className="m-0 max-w-xl text-muted-foreground">{t('body')}</p>
        {!adminHasPassword ? (
          <div role="note" className="flex flex-col gap-2 rounded-xl bg-muted p-4">
            <p className="m-0 text-sm">{t('noPassword')}</p>
            <Link href="/forgot-password" className="self-start font-semibold underline">
              {t('createPassword')}
            </Link>
          </div>
        ) : !confirming ? (
          <Button
            variant="danger"
            className="max-w-full shrink-0 break-words"
            onClick={() => {
              opened.current = true;
              setConfirming(true);
            }}
          >
            {t('label', { name: runnerName })}
          </Button>
        ) : (
          <form
            action={formAction}
            onSubmit={onSubmit}
            noValidate
            className="flex flex-col gap-3 rounded-lg border-2 border-border bg-background p-4"
          >
            <input type="hidden" name="registrationId" value={registrationId} />
            <p className="m-0 font-bold break-words">{t('question', { name: runnerName })}</p>
            <p className="m-0 text-sm text-muted-foreground">{t('confirmBody')}</p>
            <TextField
              label={t('password')}
              name="password"
              type="password"
              autoComplete="current-password"
              className="max-w-sm"
              error={passwordError ? root(passwordError as never) : undefined}
            />
            {state.formError && <FormAlert>{root(state.formError as never)}</FormAlert>}
            <div className="flex flex-wrap gap-2">
              <Button
                type="submit"
                variant="primary"
                pending={pending}
                pendingLabel={busy('deleting')}
              >
                {t('confirm')}
              </Button>
              <Button variant="outline" disabled={pending} onClick={() => setConfirming(false)}>
                {t('cancel')}
              </Button>
            </div>
          </form>
        )}
      </div>
      {done.shown && (
        <ActionDoneScreen
          title={t('doneTitle')}
          body={t('doneBody', { name: runnerName })}
          continueLabel={t('doneContinue')}
          leavingLabel={busy('loadingPanel')}
          glyph="cross"
          onContinue={done.moveOn}
          leaving={done.leaving}
          {...done.shown}
        />
      )}
    </section>
  );
}
