import { beforeEach, describe, expect, it } from 'vitest';

import { createPaymentsKit, NOW, receipt } from './payments-test-kit';
import {
  describePaymentToRevert,
  lastRevertReason,
  revertConfirmedPayment,
} from './revert-payment';
import { confirmPaymentReview } from './review-payment';
import { submitReceipt } from './submit-receipt';

describe('revertConfirmedPayment', () => {
  let kit: ReturnType<typeof createPaymentsKit>;
  let paymentId: string;

  const revert = (overrides: Partial<Parameters<typeof revertConfirmedPayment>[1]> = {}) =>
    revertConfirmedPayment(kit, {
      registrationId: 'a',
      adminId: 'admin-1',
      reason: 'The deposit is not in the bank',
      password: 'correct-password',
      ...overrides,
    });

  beforeEach(async () => {
    kit = createPaymentsKit();
    await kit.addRegistration({ id: 'a', runnerName: 'Runner A', distance: '5K' });
    await kit.addRegistration({ id: 'b', runnerName: 'Runner B', distance: '3K' });
    const submitted = await submitReceipt(kit, { ownerId: 'user-1', receipt });
    if (!submitted.ok) throw new Error('fixture failed');
    paymentId = submitted.value.id;
    const confirmed = await confirmPaymentReview(kit, { paymentId, adminId: 'admin-2' });
    if (!confirmed.ok) throw new Error('fixture failed');
    kit.emails.sent.length = 0;
  });

  it('returns every runner the payment covers to pending payment', async () => {
    const result = await revert();

    expect(result.ok).toBe(true);
    expect((await kit.registrations.findById('a'))?.status).toBe('pending_payment');
    expect((await kit.registrations.findById('b'))?.status).toBe('pending_payment');
  });

  it('records the reason, who reverted the payment, and when', async () => {
    await revert({ reason: '  The deposit is not in the bank  ' });

    expect(await kit.payments.findById(paymentId)).toMatchObject({
      status: 'reverted',
      revertReason: 'The deposit is not in the bank',
      revertedBy: 'admin-1',
      revertedAt: NOW,
      reviewedBy: 'admin-2',
    });
  });

  it('keeps each runner’s ticket so it works again once paid', async () => {
    const before = await kit.tickets.findByRegistration('a');

    await revert();

    expect(await kit.tickets.findByRegistration('a')).toEqual(before);
  });

  it('gives back the same ticket when a new payment is confirmed', async () => {
    const before = await kit.tickets.findByRegistration('a');
    await revert();
    const resubmitted = await submitReceipt(kit, { ownerId: 'user-1', receipt });
    if (!resubmitted.ok) throw new Error('fixture failed');

    await confirmPaymentReview(kit, { paymentId: resubmitted.value.id, adminId: 'admin-2' });

    const confirmation = kit.emails.sent.find(
      (email) =>
        email.template === 'registration_confirmed' && email.data.runnerName === 'Runner A',
    );
    expect(confirmation?.data).toMatchObject({ ticketId: before?.id });
    expect(await kit.tickets.findByRegistration('a')).toEqual(before);
  });

  it('describes the payment an admin may revert for the dialog', async () => {
    expect(await describePaymentToRevert(kit, 'b')).toEqual({
      holderName: 'Holder One',
      amountCents: 20000,
      runnerNames: ['Runner A', 'Runner B'],
      blockedByKit: false,
    });
  });

  it('says the reversion is blocked once any covered kit is delivered', async () => {
    await kit.pickups.insert({
      id: 'pickup-2',
      registrationId: 'a',
      deliveredBy: 'admin-2',
      deliveredAt: NOW,
      collectedBy: null,
      undoneBy: null,
      undoneAt: null,
    });

    expect(await describePaymentToRevert(kit, 'b')).toMatchObject({ blockedByKit: true });
  });

  it('has nothing to describe once the payment is reverted', async () => {
    await revert();

    expect(await describePaymentToRevert(kit, 'a')).toBeNull();
  });

  it('emails the account holder the reason and the runners it affects', async () => {
    await revert();

    const emails = kit.emails.sent.filter((email) => email.template === 'payment_reverted');
    expect(emails).toEqual([
      {
        template: 'payment_reverted',
        to: 'holder@example.test',
        locale: 'es',
        idempotencyKey: `payment_reverted:${paymentId}`,
        data: {
          reason: 'The deposit is not in the bank',
          runners: [
            { name: 'Runner A', distance: '5K' },
            { name: 'Runner B', distance: '3K' },
          ],
          paymentUrl: 'https://app.test/es/payment',
        },
      },
    ]);
  });

  it('emails every other admin, but not the admin who reverted it', async () => {
    await revert();

    const emails = kit.emails.sent.filter((email) => email.template === 'admin_payment_reverted');
    expect(emails).toEqual([
      {
        template: 'admin_payment_reverted',
        to: 'admin-b@example.test',
        locale: 'es',
        idempotencyKey: `admin_payment_reverted:${paymentId}:admin-b@example.test`,
        data: {
          revertedBy: 'Admin One',
          holderName: 'Holder One',
          runners: [
            { name: 'Runner A', distance: '5K' },
            { name: 'Runner B', distance: '3K' },
          ],
          amountCents: 20000,
          reason: 'The deposit is not in the bank',
          registrationUrl: 'https://app.test/es/admin/registrations/a',
        },
      },
    ]);
  });

  it.each([
    ['', 'payments.password_required'],
    ['wrong-password', 'payments.wrong_password'],
  ])('asks for the admin’s password, refusing %j', async (password, code) => {
    expect(await revert({ password })).toEqual({ ok: false, error: { code } });
    expect((await kit.registrations.findById('a'))?.status).toBe('confirmed');
    expect(kit.emails.sent).toEqual([]);
  });

  it('requires a reason and changes nothing without one', async () => {
    expect(await revert({ reason: '   ' })).toEqual({
      ok: false,
      error: { code: 'payments.revert_reason_required' },
    });
    expect((await kit.payments.findById(paymentId))?.status).toBe('confirmed');
    expect((await kit.registrations.findById('b'))?.status).toBe('confirmed');
    expect(kit.emails.sent).toEqual([]);
  });

  it('refuses while any kit the payment covers has been delivered', async () => {
    await kit.pickups.insert({
      id: 'pickup-1',
      registrationId: 'b',
      deliveredBy: 'admin-2',
      deliveredAt: NOW,
      collectedBy: null,
      undoneBy: null,
      undoneAt: null,
    });

    expect(await revert()).toEqual({
      ok: false,
      error: { code: 'payments.kit_already_delivered' },
    });
    expect((await kit.registrations.findById('a'))?.status).toBe('confirmed');
  });

  it('refuses a registration that no confirmed payment covers', async () => {
    await kit.addRegistration({ id: 'manual', status: 'confirmed' });

    expect(await revert({ registrationId: 'manual' })).toEqual({
      ok: false,
      error: { code: 'payments.no_confirmed_payment' },
    });
  });

  it('refuses to revert the same payment twice', async () => {
    await revert();

    expect(await revert()).toEqual({
      ok: false,
      error: { code: 'payments.no_confirmed_payment' },
    });
  });
});

describe('lastRevertReason', () => {
  let kit: ReturnType<typeof createPaymentsKit>;

  beforeEach(async () => {
    kit = createPaymentsKit();
    await kit.addRegistration({ id: 'a' });
    const submitted = await submitReceipt(kit, { ownerId: 'user-1', receipt });
    if (!submitted.ok) throw new Error('fixture failed');
    await confirmPaymentReview(kit, { paymentId: submitted.value.id, adminId: 'admin-2' });
    await revertConfirmedPayment(kit, {
      registrationId: 'a',
      adminId: 'admin-1',
      reason: 'Not in the bank',
      password: 'correct-password',
    });
  });

  it('gives the reason of the runner’s reverted payment', async () => {
    expect(lastRevertReason(await kit.payments.listAll(), 'a')).toBe('Not in the bank');
  });

  it('forgets it once a newer payment covers the runner', async () => {
    const later = new Date(NOW.getTime() + 60_000);
    await submitReceipt({ ...kit, clock: { now: () => later } }, { ownerId: 'user-1', receipt });

    expect(lastRevertReason(await kit.payments.listAll(), 'a')).toBeNull();
  });

  it('has nothing for a runner no reverted payment covers', async () => {
    expect(lastRevertReason(await kit.payments.listAll(), 'other')).toBeNull();
  });
});
