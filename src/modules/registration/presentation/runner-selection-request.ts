import { z } from 'zod';

import type { RunnerSelection } from '../domain/runner-selection';

const runnerSelectionSchema = z.discriminatedUnion('scope', [
  z.object({ scope: z.literal('paid') }),
  z.object({ scope: z.literal('all') }),
  z.object({ scope: z.literal('custom'), ids: z.array(z.uuid()) }),
]);

/** How an admin dialog sends its choice of runners: the scope and, for `custom`, the IDs. */
export type RunnerSelectionRequest = z.input<typeof runnerSelectionSchema>;

/**
 * Validates the runners an admin chose for a download.
 *
 * @remarks
 * Other fields of the body, such as a print layout, are ignored here.
 *
 * @param body - The parsed JSON body.
 * @returns The selection, or `null` when the body does not hold a valid one.
 */
export function parseRunnerSelection(body: unknown): RunnerSelection | null {
  const parsed = runnerSelectionSchema.safeParse(body);
  if (!parsed.success) return null;
  const request = parsed.data;
  return request.scope === 'custom'
    ? { scope: 'custom', registrationIds: request.ids }
    : { scope: request.scope };
}
