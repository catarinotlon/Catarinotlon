import { z } from 'zod';

import { parseRunnerSelection, type RunnerSelectionRequest } from '@/modules/registration';

import type { PrintBibSheetsInput } from '../application/use-cases/print-bib-sheets';

const layoutSchema = z.object({ layout: z.enum(['full', 'half', 'tabloid']) });

/** The body the bib print dialog sends: the layout and the chosen runners. */
export type BibSheetRequest = z.input<typeof layoutSchema> & RunnerSelectionRequest;

/**
 * Validates a bib print request from the admin panel.
 *
 * @param body - The parsed JSON body.
 * @returns The use case's input, or `null` when the body is not a valid request.
 */
export function parseBibSheetRequest(body: unknown): PrintBibSheetsInput | null {
  const layout = layoutSchema.safeParse(body);
  const selection = parseRunnerSelection(body);
  if (!layout.success || !selection) return null;
  return { layout: layout.data.layout, selection };
}
