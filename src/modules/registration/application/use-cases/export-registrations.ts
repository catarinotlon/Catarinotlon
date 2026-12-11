import { err, ok, type DomainError, type Result } from '@/shared/domain/result';

import { selectRegistrations, type RunnerSelection } from '../../domain/runner-selection';
import type { RegistrationRepository } from '../ports/registration-repository';
import {
  buildRegistrationsCsv,
  buildShirtNamesCsv,
  type RegistrationsCsvHeaders,
  type ShirtNamesCsvHeaders,
  type ShirtSizesReader,
  type StatusLabels,
} from './admin-registrations';

/** The two admin exports: every registration, or the shirt names for the printer. */
export type ExportKind = 'registrations' | 'shirts';

/** Ports required by {@link exportRegistrations}. */
export interface ExportRegistrationsDeps {
  /** Registration storage. */
  readonly registrations: RegistrationRepository;
  /** Reader of the sizes on offer, which orders the shirt names export. */
  readonly shirtSizes: ShirtSizesReader;
}

/** Input of {@link exportRegistrations}. */
export interface ExportRegistrationsInput {
  /** Which export. */
  readonly kind: ExportKind;
  /** Which runners go in. */
  readonly selection: RunnerSelection;
  /** The localized column titles and status names. */
  readonly labels: {
    readonly registrations: RegistrationsCsvHeaders;
    readonly shirts: ShirtNamesCsvHeaders;
    readonly statuses: StatusLabels;
  };
}

/**
 * Builds an admin export of the runners the admin chose.
 *
 * @remarks
 * Only active registrations are exported. The caller must have checked that
 * the reader is an admin. The file is generated on request and never stored.
 *
 * @param deps - The required ports.
 * @param input - The export, the selection, and the labels.
 * @returns CSV text, or `registration.nothing_to_export` when no runner matches.
 *
 * @example
 * ```ts
 * const csv = await exportRegistrations(deps, { kind: 'shirts', selection: { scope: 'paid' }, labels });
 * ```
 */
export async function exportRegistrations(
  deps: ExportRegistrationsDeps,
  input: ExportRegistrationsInput,
): Promise<Result<string, DomainError<'registration.nothing_to_export'>>> {
  const chosen = selectRegistrations(await deps.registrations.listAll(), input.selection);
  if (chosen.length === 0) return err('registration.nothing_to_export');

  if (input.kind === 'registrations') {
    return ok(buildRegistrationsCsv(chosen, input.labels.registrations, input.labels.statuses));
  }
  return ok(buildShirtNamesCsv(chosen, await deps.shirtSizes.read(), input.labels.shirts));
}
