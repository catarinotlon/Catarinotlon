import type { Registration } from './registration';

/**
 * Which runners an admin download includes: the bib numbers or an export.
 *
 * @remarks
 * `paid`: only confirmed registrations. `all`: every active registration,
 * paid or not. `custom`: the registrations the admin picked.
 */
export type RunnerSelection =
  | { readonly scope: 'paid' }
  | { readonly scope: 'all' }
  | { readonly scope: 'custom'; readonly registrationIds: readonly string[] };

/**
 * Applies a selection to the registrations.
 *
 * @remarks
 * A picked ID that matches no registration (for example, a runner removed
 * meanwhile) is ignored.
 *
 * @param all - The active registrations.
 * @param selection - Which runners to keep.
 * @returns The selected registrations, in their original order.
 */
export function selectRegistrations(
  all: readonly Registration[],
  selection: RunnerSelection,
): Registration[] {
  if (selection.scope === 'paid') return all.filter((item) => item.status === 'confirmed');
  if (selection.scope === 'all') return [...all];
  const picked = new Set(selection.registrationIds);
  return all.filter((item) => picked.has(item.id));
}
