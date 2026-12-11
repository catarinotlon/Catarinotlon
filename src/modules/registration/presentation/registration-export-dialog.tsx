'use client';

import { useTranslations } from 'next-intl';

import { downloadFile } from '@/shared/ui/download-file';
import {
  RunnerSelectionDialog,
  type DownloadOutcome,
  type SelectableRunner,
} from '@/shared/ui/runner-selection-dialog';

import type { ExportKind } from '../application/use-cases/export-registrations';
import type { RunnerSelectionRequest } from './runner-selection-request';

/** Downloads an export for the chosen runners. */
export type ExportDownload = (
  kind: ExportKind,
  request: RunnerSelectionRequest,
) => Promise<DownloadOutcome>;

/** Props of {@link RegistrationExportDialog}. */
export interface RegistrationExportDialogProps {
  /** Which export: every registration, or the shirt names for the printer. */
  kind: ExportKind;
  /** Every active runner, in the order to list them. */
  runners: readonly SelectableRunner[];
  /** Fetches and saves the CSV. Defaults to the admin export route. */
  download?: ExportDownload;
}

/** Posts the choice to the admin export route and saves the CSV. */
export const downloadExport: ExportDownload = (kind, request) =>
  downloadFile(`/api/admin/exports/${kind}`, request, `catarinotlon-${kind}.csv`);

const TEXTS = {
  registrations: { trigger: 'exportRegistrations', intro: 'registrationsIntro' },
  shirts: { trigger: 'exportShirts', intro: 'shirtsIntro' },
} as const;

/**
 * An admin export with a choice of runners: the button in the admin list and its dialog.
 *
 * @remarks
 * The admin picks the paid runners (the default), all of them, or the ones
 * they tick, as for the bib numbers, and downloads the CSV. The printer's
 * export keeps the dark button it always had.
 *
 * @param props - The export, the runners and, for stories, the download.
 * @returns The button and the dialog.
 */
export function RegistrationExportDialog({
  kind,
  runners,
  download = downloadExport,
}: RegistrationExportDialogProps) {
  const t = useTranslations('admin.exports');
  const list = useTranslations('admin.list');
  const busy = useTranslations('busy');
  const texts = TEXTS[kind];

  return (
    <RunnerSelectionDialog
      triggerLabel={list(texts.trigger)}
      triggerVariant={kind === 'shirts' ? 'inverse' : 'outline'}
      title={list(texts.trigger)}
      intro={t(texts.intro)}
      scopeLegend={t('scope')}
      runners={runners}
      summary={(count) => t('summary', { count })}
      downloadLabel={t('download')}
      pendingLabel={busy('generatingCsv')}
      onDownload={(choice) => download(kind, choice)}
    />
  );
}
