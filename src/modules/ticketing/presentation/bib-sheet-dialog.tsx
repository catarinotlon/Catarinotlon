'use client';

import { useTranslations } from 'next-intl';
import { useState } from 'react';

import { downloadFile } from '@/shared/ui/download-file';
import {
  RunnerSelectionDialog,
  SelectionOption,
  type DownloadOutcome,
  type SelectableRunner,
} from '@/shared/ui/runner-selection-dialog';

import { paperFor, sheetsFor, type BibLayout } from '../domain/bib-sheet';
import type { BibSheetRequest } from './bib-sheet-request';

/** One runner the admin can print a bib for. */
export type BibPrintRunner = SelectableRunner;

/** Downloads the PDF for a request. */
export type BibSheetDownload = (request: BibSheetRequest) => Promise<DownloadOutcome>;

/** Props of {@link BibSheetDialog}. */
export interface BibSheetDialogProps {
  /** Every active runner, in print order. */
  runners: readonly BibPrintRunner[];
  /** Fetches and saves the PDF. Defaults to the admin bib route. */
  download?: BibSheetDownload;
}

/** Posts the request to the admin route and saves the PDF. */
export const downloadBibSheets: BibSheetDownload = (request) =>
  downloadFile('/api/admin/bibs', request, 'catarinotlon-numeros.pdf');

/**
 * Prints the runners' bib numbers: the button in the admin list and its dialog.
 *
 * @remarks
 * Besides which numbers (see `RunnerSelectionDialog`), the admin picks one bib
 * per letter sheet, two per letter sheet (half letter each), or four per
 * tabloid ("doble carta") sheet (half letter each), and the summary says how
 * many numbers and sheets, of which paper, the PDF will have.
 *
 * @param props - The runners and, for stories, the download.
 * @returns The button and the dialog.
 */
export function BibSheetDialog({ runners, download = downloadBibSheets }: BibSheetDialogProps) {
  const t = useTranslations('admin.bibs');
  const busy = useTranslations('busy');
  const [layout, setLayout] = useState<BibLayout>('full');
  const layouts = [
    ['full', 'layoutFull', 'layoutFullHelp'],
    ['half', 'layoutHalf', 'layoutHalfHelp'],
    ['tabloid', 'layoutTabloid', 'layoutTabloidHelp'],
  ] as const;

  return (
    <RunnerSelectionDialog
      triggerLabel={t('open')}
      title={t('title')}
      intro={t('intro')}
      scopeLegend={t('scope')}
      runners={runners}
      summary={(count) =>
        t('summary', { count, sheets: sheetsFor(count, layout), paper: paperFor(layout) })
      }
      downloadLabel={t('download')}
      pendingLabel={busy('generatingPdf')}
      onDownload={(choice) => download({ layout, ...choice })}
    >
      <fieldset className="m-0 flex flex-col gap-2 border-0 p-0">
        <legend className="mb-2 p-0 font-semibold">{t('layout')}</legend>
        <div className="flex flex-col gap-2">
          {layouts.map(([value, title, help]) => (
            <SelectionOption
              key={value}
              name="bib-layout"
              checked={layout === value}
              onChange={() => setLayout(value)}
              title={t(title)}
              help={t(help)}
            />
          ))}
        </div>
      </fieldset>
    </RunnerSelectionDialog>
  );
}
