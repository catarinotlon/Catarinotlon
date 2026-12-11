import {
  revertConfirmation,
  type Registration,
  type RegistrationRepository,
} from '@/modules/registration';
import type { KitPickupRepository } from '@/modules/ticketing';
import { sendAfterCommit, type EmailRunner } from '@/shared/domain/email';
import { err, ok, type DomainError, type Result } from '@/shared/domain/result';

import {
  revertPayment,
  type Payment,
  type PaymentNotConfirmed,
  type RevertReasonRequired,
} from '../../domain/payment';
import type { PaymentRepository } from '../ports/payment-repository';
import type { PaymentContacts, PaymentPasswordVerifier } from '../ports/payment-support';
import type { ReviewPaymentDeps } from './review-payment';

const ADMIN_LOCALE = 'es';

/** Ports required by {@link revertConfirmedPayment}. */
export interface RevertPaymentDeps extends ReviewPaymentDeps {
  /** Kit deliveries, which block a reversion. */
  readonly pickups: Pick<KitPickupRepository, 'activeFor'>;
  /** Password re-check of the reverting admin. */
  readonly passwords: PaymentPasswordVerifier;
}

/** What an admin sends to revert a payment. */
export interface RevertPaymentInput {
  /** The registration the admin is looking at. Its confirmed payment is reverted. */
  readonly registrationId: string;
  /** The reverting admin. */
  readonly adminId: string;
  /** Why the payment is reverted. Sent to the account holder and the other admins. */
  readonly reason: string;
  /** The admin's password. */
  readonly password: string;
}

/** Expected failures of {@link revertConfirmedPayment}. */
export type RevertPaymentError =
  | DomainError<'payments.password_required'>
  | DomainError<'payments.wrong_password'>
  | DomainError<'payments.no_confirmed_payment'>
  | DomainError<'payments.kit_already_delivered'>
  | PaymentNotConfirmed
  | RevertReasonRequired;

/**
 * Finds the confirmed payment that covers a registration.
 *
 * @remarks
 * A registration confirmed by hand, with no payment, has none, so it cannot be reverted.
 *
 * @param payments - Payment storage.
 * @param registrationId - The registration.
 * @returns The confirmed payment, or `null`.
 *
 * @example
 * ```ts
 * const payment = await findConfirmedPayment(payments, registrationId);
 * ```
 */
export async function findConfirmedPayment(
  payments: Pick<PaymentRepository, 'listAll'>,
  registrationId: string,
): Promise<Payment | null> {
  const all = await payments.listAll();
  return (
    all.find(
      (item) => item.status === 'confirmed' && item.registrationIds.includes(registrationId),
    ) ?? null
  );
}

/** What an admin sees before reverting a payment. */
export interface PaymentToRevert {
  /** The account holder, who gets the email. */
  readonly holderName: string;
  /** The payment's amount, in cents. */
  readonly amountCents: number;
  /** Every runner the payment covers. */
  readonly runnerNames: readonly string[];
  /** Whether a covered kit was delivered, which blocks the reversion. */
  readonly blockedByKit: boolean;
}

/**
 * Describes the confirmed payment covering a registration, for the revert dialog.
 *
 * @param deps - Payment and registration storage, kit deliveries, and contacts.
 * @param registrationId - The registration the admin is looking at.
 * @returns The description, or `null` when no confirmed payment covers it.
 *
 * @example
 * ```ts
 * const toRevert = await describePaymentToRevert(deps, registrationId);
 * ```
 */
export async function describePaymentToRevert(
  deps: {
    readonly payments: Pick<PaymentRepository, 'listAll'>;
    readonly registrations: Pick<RegistrationRepository, 'findById'>;
    readonly pickups: Pick<KitPickupRepository, 'activeFor'>;
    readonly contacts: Pick<PaymentContacts, 'accountHolder'>;
  },
  registrationId: string,
): Promise<PaymentToRevert | null> {
  const payment = await findConfirmedPayment(deps.payments, registrationId);
  if (!payment) return null;

  const covered = await Promise.all(
    payment.registrationIds.map((id) => deps.registrations.findById(id)),
  );
  const deliveries = await Promise.all(
    payment.registrationIds.map((id) => deps.pickups.activeFor(id)),
  );
  const holder = await deps.contacts.accountHolder(payment.ownerId);
  return {
    holderName: holder?.name ?? '',
    amountCents: payment.amountCents,
    runnerNames: covered.flatMap((item) => (item ? [item.runnerName] : [])),
    blockedByKit: deliveries.some((item) => item !== null),
  };
}

/**
 * Gives why a runner's payment was reverted, while that is still their latest payment.
 *
 * @param payments - Payments to look through.
 * @param registrationId - The runner's registration.
 * @returns The reason, or `null` when the newest payment covering the runner was not reverted.
 *
 * @example
 * ```ts
 * const reason = lastRevertReason(await payments.listByOwner(ownerId), registrationId);
 * ```
 */
export function lastRevertReason(
  payments: readonly Payment[],
  registrationId: string,
): string | null {
  const newest = payments
    .filter((item) => item.registrationIds.includes(registrationId))
    .reduce<Payment | null>(
      (latest, item) => (!latest || item.createdAt >= latest.createdAt ? item : latest),
      null,
    );
  return newest?.status === 'reverted' ? newest.revertReason : null;
}

function asEmailRunners(registrations: readonly Registration[]): EmailRunner[] {
  return registrations.map((item) => ({ name: item.runnerName, distance: item.distance }));
}

/**
 * Reverts the confirmed payment that covers a registration, for example one
 * confirmed by mistake.
 *
 * @remarks
 * Every runner the payment covers returns to `pending_payment` and keeps their
 * bib number and ticket, which works again once a new payment is confirmed. It
 * needs the admin's password and a reason, and it is refused while any covered
 * kit is delivered. The account holder and every other admin get an email with
 * the reason. The caller must have verified that `adminId` is an admin.
 *
 * @param deps - The required ports.
 * @param input - The registration, the admin, the reason, and the password.
 * @returns The reverted payment, or an expected error.
 *
 * @example
 * ```ts
 * const result = await revertConfirmedPayment(deps, { registrationId, adminId, reason, password });
 * ```
 */
export async function revertConfirmedPayment(
  deps: RevertPaymentDeps,
  input: RevertPaymentInput,
): Promise<Result<Payment, RevertPaymentError>> {
  if (!input.password) return err('payments.password_required');
  if (!(await deps.passwords.verify(input.adminId, input.password))) {
    return err('payments.wrong_password');
  }

  const outcome = await deps.unitOfWork.run(async ({ payments, registrations }) => {
    const payment = await findConfirmedPayment(payments, input.registrationId);
    if (!payment) return { result: err('payments.no_confirmed_payment' as const), covered: [] };

    for (const registrationId of payment.registrationIds) {
      if (await deps.pickups.activeFor(registrationId)) {
        return { result: err('payments.kit_already_delivered' as const), covered: [] };
      }
    }

    const reverted = revertPayment(payment, {
      reason: input.reason,
      reviewerId: input.adminId,
      at: deps.clock.now(),
    });
    if (!reverted.ok) return { result: reverted, covered: [] };

    const covered: Registration[] = [];
    for (const registrationId of payment.registrationIds) {
      const registration = await registrations.findById(registrationId);
      const pending = registration ? revertConfirmation(registration) : null;
      if (!pending?.ok) {
        throw new Error(`Payment ${payment.id} covers a registration that is not confirmed`);
      }
      await registrations.update(pending.value);
      covered.push(pending.value);
    }
    await payments.update(reverted.value);
    return { result: reverted, covered };
  });

  if (!outcome.result.ok) return outcome.result;
  const payment = outcome.result.value;
  const runners = asEmailRunners(outcome.covered);
  const reason = payment.revertReason ?? '';

  const holder = await deps.contacts.accountHolder(payment.ownerId);
  if (holder) {
    await sendAfterCommit(deps, {
      template: 'payment_reverted',
      to: holder.email,
      locale: holder.locale,
      idempotencyKey: `payment_reverted:${payment.id}`,
      data: { reason, runners, paymentUrl: deps.links.payment(holder.locale) },
    });
  }

  const actor = await deps.contacts.accountHolder(input.adminId);
  const actorEmail = actor?.email.toLowerCase();
  for (const adminEmail of await deps.contacts.adminEmails()) {
    if (adminEmail.toLowerCase() === actorEmail) continue;
    await sendAfterCommit(deps, {
      template: 'admin_payment_reverted',
      to: adminEmail,
      locale: ADMIN_LOCALE,
      idempotencyKey: `admin_payment_reverted:${payment.id}:${adminEmail}`,
      data: {
        revertedBy: actor?.name ?? '',
        holderName: holder?.name ?? '',
        runners,
        amountCents: payment.amountCents,
        reason,
        registrationUrl: deps.links.adminRegistration(input.registrationId, ADMIN_LOCALE),
      },
    });
  }

  return ok(payment);
}
