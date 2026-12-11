'use client';

import { useTranslations } from 'next-intl';
import { useId, useRef, useState, type ReactNode } from 'react';

import { Button, type ButtonProps } from './button';
import { cn } from './cn';
import { FormAlert } from './form-fields';

/** One runner an admin can include in a download. */
export interface SelectableRunner {
  /** The registration's UUID. */
  readonly id: string;
  /** The runner's full name, shown only to pick them. */
  readonly runnerName: string;
  /** The bib number. */
  readonly bibNumber: string;
  /** The race distance. */
  readonly distance: string;
  /** Whether the payment is confirmed. */
  readonly paid: boolean;
}

/** Which runners the admin chose: the paid ones, all, or the ones they ticked. */
export type RunnerChoice =
  { readonly scope: 'paid' | 'all' } | { readonly scope: 'custom'; readonly ids: string[] };

/** How a download ended: saved, nothing left to include, or failed. */
export type DownloadOutcome = 'ok' | 'empty' | 'error';

type Scope = RunnerChoice['scope'];

/** Props of {@link RunnerSelectionDialog}. */
export interface RunnerSelectionDialogProps {
  /** The text of the button that opens the dialog. */
  triggerLabel: string;
  /** The look of that button, to match the action it stands for. */
  triggerVariant?: ButtonProps['variant'];
  /** The dialog's title. */
  title: string;
  /** One line on what the download contains. */
  intro: string;
  /** The question above the choice of runners. */
  scopeLegend: string;
  /** Every active runner, in the order to list them. */
  runners: readonly SelectableRunner[];
  /** The live summary for a number of chosen runners. */
  summary: (count: number) => string;
  /** The download button's text. */
  downloadLabel: string;
  /** What the download button says while the server works. */
  pendingLabel: string;
  /** Downloads the file for the choice. */
  onDownload: (choice: RunnerChoice) => Promise<DownloadOutcome>;
  /** More options, shown above the choice of runners. */
  children?: ReactNode;
}

function Choice({
  name,
  checked,
  onChange,
  title,
  help,
}: {
  name: string;
  checked: boolean;
  onChange: () => void;
  title: ReactNode;
  help: ReactNode;
}) {
  return (
    <label
      className={cn(
        'flex min-h-11 cursor-pointer items-start gap-3 rounded-lg border-2 p-3 focus-within:outline-3 focus-within:outline-offset-2 focus-within:outline-focus',
        checked ? 'border-foreground bg-muted' : 'border-input-border bg-input',
      )}
    >
      <input
        type="radio"
        name={name}
        checked={checked}
        onChange={onChange}
        className="mt-1 size-5 shrink-0 accent-primary"
      />
      <span className="flex flex-col">
        <span className="font-bold">{title}</span>
        <span className="text-sm text-muted-foreground">{help}</span>
      </span>
    </label>
  );
}

/**
 * One choice of a {@link RunnerSelectionDialog}'s extra options: a radio card
 * with a title and a line of help.
 *
 * @param props - The group name, whether it is chosen, the handler, and the texts.
 * @returns The labeled radio button.
 */
export const SelectionOption = Choice;

/**
 * A button that opens a dialog to choose which runners an admin download
 * includes, and downloads it.
 *
 * @remarks
 * The choices are only the paid runners (the default), all of them, or the
 * ones the admin ticks, and each one shows how many runners it takes. A live
 * summary says what the download will hold. The download button waits with a
 * spinner, cannot be pressed twice, and is off while nothing is chosen. The
 * bib numbers and both exports use it. Runner names are untrusted text and
 * masked in recordings.
 *
 * @param props - The texts, the runners, the download, and any extra options.
 * @returns The button and its dialog.
 */
export function RunnerSelectionDialog({
  triggerLabel,
  triggerVariant = 'outline',
  title,
  intro,
  scopeLegend,
  runners,
  summary,
  downloadLabel,
  pendingLabel,
  onDownload,
  children,
}: RunnerSelectionDialogProps) {
  const t = useTranslations('runnerSelection');
  const titleId = useId();
  const groupName = useId();
  const dialog = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  const [scope, setScope] = useState<Scope>('paid');
  const [picked, setPicked] = useState<ReadonlySet<string>>(new Set());
  const [pending, setPending] = useState(false);
  const [failure, setFailure] = useState<'error' | 'empty' | null>(null);

  const counts: Record<Scope, number> = {
    paid: runners.filter((runner) => runner.paid).length,
    all: runners.length,
    custom: picked.size,
  };
  const count = counts[scope];
  const scopes: readonly Scope[] = ['paid', 'all', 'custom'];
  const labels = {
    paid: ['scopePaid', 'scopePaidHelp'],
    all: ['scopeAll', 'scopeAllHelp'],
    custom: ['scopeCustom', 'scopeCustomHelp'],
  } as const;

  const toggle = (id: string) => {
    setPicked((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };
  const submit = async () => {
    setPending(true);
    setFailure(null);
    const outcome = await onDownload(
      scope === 'custom'
        ? {
            scope,
            ids: runners.filter((runner) => picked.has(runner.id)).map((runner) => runner.id),
          }
        : { scope },
    );
    setPending(false);
    if (outcome !== 'ok') setFailure(outcome);
  };

  return (
    <>
      <Button
        variant={triggerVariant}
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => {
          setOpen(true);
          dialog.current?.showModal();
        }}
      >
        {triggerLabel}
      </Button>
      <dialog
        ref={dialog}
        aria-labelledby={titleId}
        onClose={() => setOpen(false)}
        onClick={(event) => {
          if (event.target === event.currentTarget) dialog.current?.close();
        }}
        className="m-auto max-h-[calc(100dvh-2rem)] w-[min(40rem,calc(100vw-2rem))] max-w-none overflow-y-auto rounded-2xl border border-border bg-surface p-0 text-foreground shadow-2xl backdrop:bg-ink/60"
      >
        {open && (
          <div className="flex flex-col gap-5 p-5 sm:p-6">
            <div className="flex items-start justify-between gap-3">
              <div className="flex flex-col gap-1">
                <h2 id={titleId} className="m-0 font-heading text-3xl">
                  {title}
                </h2>
                <p className="m-0 text-sm text-muted-foreground">{intro}</p>
              </div>
              <button
                type="button"
                aria-label={t('close')}
                onClick={() => dialog.current?.close()}
                className="inline-flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-full text-foreground hover:bg-muted"
              >
                <svg viewBox="0 0 24 24" aria-hidden="true" className="size-6">
                  <path
                    d="M6 6l12 12M18 6L6 18"
                    stroke="currentColor"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                  />
                </svg>
              </button>
            </div>

            {children}

            <fieldset className="m-0 flex flex-col gap-2 border-0 p-0">
              <legend className="mb-2 p-0 font-semibold">{scopeLegend}</legend>
              {scopes.map((option) => (
                <Choice
                  key={option}
                  name={groupName}
                  checked={scope === option}
                  onChange={() => setScope(option)}
                  title={t(labels[option][0], { count: counts[option] })}
                  help={t(labels[option][1])}
                />
              ))}
            </fieldset>

            {scope === 'custom' && (
              <fieldset
                data-private
                className="m-0 flex flex-col gap-2 rounded-lg border-2 border-border p-3"
              >
                <legend className="px-1 font-semibold">{t('runners')}</legend>
                <div className="flex flex-wrap gap-2">
                  <Button
                    variant="ghost"
                    className="px-3 py-1.5 text-sm"
                    onClick={() => setPicked(new Set(runners.map((runner) => runner.id)))}
                  >
                    {t('selectAll')}
                  </Button>
                  <Button
                    variant="ghost"
                    className="px-3 py-1.5 text-sm"
                    onClick={() => setPicked(new Set())}
                  >
                    {t('selectNone')}
                  </Button>
                </div>
                <ul className="m-0 flex max-h-72 list-none flex-col overflow-y-auto p-0">
                  {runners.map((runner) => (
                    <li key={runner.id} className="border-b border-border last:border-b-0">
                      <label className="flex min-h-11 cursor-pointer items-center gap-3 px-1 py-2">
                        <input
                          type="checkbox"
                          checked={picked.has(runner.id)}
                          onChange={() => toggle(runner.id)}
                          className="size-5 shrink-0 accent-primary"
                        />
                        <span className="min-w-0 flex-1 break-words">{runner.runnerName}</span>
                        <span className="shrink-0 font-semibold tabular-nums">
                          {runner.bibNumber}
                        </span>
                        <span className="w-8 shrink-0 font-heading text-lg">{runner.distance}</span>
                        <span className="w-20 shrink-0 text-sm text-muted-foreground">
                          {runner.paid ? t('paid') : t('unpaid')}
                        </span>
                      </label>
                    </li>
                  ))}
                </ul>
              </fieldset>
            )}

            <p
              role="status"
              className="m-0 rounded-lg bg-muted px-4 py-3 font-semibold text-foreground"
            >
              {summary(count)}
            </p>

            {failure && <FormAlert>{t(failure)}</FormAlert>}

            <Button
              variant="primary"
              fullWidth
              disabled={count === 0}
              pending={pending}
              pendingLabel={pendingLabel}
              onClick={submit}
            >
              {downloadLabel}
            </Button>
          </div>
        )}
      </dialog>
    </>
  );
}
