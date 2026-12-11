import {
  selectRegistrations,
  type RegistrationRepository,
  type RunnerSelection,
} from '@/modules/registration';
import { err, ok, type DomainError, type Result } from '@/shared/domain/result';

import { orderBibs, type BibLayout } from '../../domain/bib-sheet';
import type { BibSheetRenderer } from '../ports/bib-sheet-renderer';

/**
 * Which bib numbers to print: the paid runners, all of them, or the ones the
 * admin picked.
 */
export type BibSelection = RunnerSelection;

/** Ports required by {@link printBibSheets}. */
export interface PrintBibSheetsDeps {
  /** Registration storage. */
  readonly registrations: RegistrationRepository;
  /** PDF renderer. */
  readonly renderer: BibSheetRenderer;
}

/** Input of {@link printBibSheets}. */
export interface PrintBibSheetsInput {
  /** One or two bibs per letter sheet, or four per tabloid sheet. */
  readonly layout: BibLayout;
  /** Which bibs to print. */
  readonly selection: BibSelection;
}

/**
 * Renders the chosen bib numbers as a printable PDF (letter or tabloid) for the admins.
 *
 * @remarks
 * Only active registrations are printed: a removed runner, even if picked,
 * is left out. The bibs come out 3K first, each distance from the lowest
 * number up. The PDF carries only the number and the distance, never the
 * runner's name. The caller must have checked that the reader is an admin.
 *
 * @param deps - The required ports.
 * @param input - The layout and the selection.
 * @returns The PDF bytes, or `ticketing.no_bibs` when nothing matches.
 *
 * @example
 * ```ts
 * const pdf = await printBibSheets(deps, { layout: 'half', selection: { scope: 'paid' } });
 * ```
 */
export async function printBibSheets(
  deps: PrintBibSheetsDeps,
  input: PrintBibSheetsInput,
): Promise<Result<Uint8Array, DomainError<'ticketing.no_bibs'>>> {
  const chosen = selectRegistrations(await deps.registrations.listAll(), input.selection);
  if (chosen.length === 0) return err('ticketing.no_bibs');

  const bibs = orderBibs(
    chosen.map((item) => ({ bibNumber: item.bibNumber, distance: item.distance })),
  );
  return ok(await deps.renderer.render({ layout: input.layout, bibs }));
}
