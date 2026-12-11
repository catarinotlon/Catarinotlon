import { describe, expect, it } from 'vitest';

import type { EmailMessage } from '@/shared/domain/email';

import { renderEmail } from './render-email';

const envelope = { to: 'runner@example.test', locale: 'es', idempotencyKey: 'key-1' };

const samples: EmailMessage[] = [
  {
    ...envelope,
    template: 'verify_email',
    data: { name: 'Sofía', url: 'https://app.test/verify' },
  },
  {
    ...envelope,
    template: 'reset_password',
    data: { name: 'Sofía', url: 'https://app.test/reset' },
  },
  {
    ...envelope,
    template: 'registration_confirmed',
    data: {
      runnerName: 'Sofía',
      distance: '5K',
      bibNumber: '48213',
      shirtName: 'SOFI',
      shirtSize: 'SIZE-A',
      accountUrl: 'https://app.test/account',
      ticketId: '7f1c2d3e-0000-4000-8000-000000000001',
    },
  },
  {
    ...envelope,
    template: 'race_reminder',
    data: {
      runnerName: 'Sofía',
      distance: '5K',
      bibNumber: '48213',
      accountUrl: 'https://app.test/account',
      daysLeft: 3,
    },
  },
  {
    ...envelope,
    template: 'shirt_name_updated',
    data: { runnerName: 'Sofía', shirtName: 'SOFI', accountUrl: 'https://app.test/account' },
  },
  {
    ...envelope,
    template: 'receipt_received',
    data: {
      runners: [{ name: 'Sofía', distance: '5K' }],
      amountCents: 12345,
      accountUrl: 'https://app.test/account',
      uploadedAt: new Date('2026-01-15T18:00:00.000Z'),
    },
  },
  {
    ...envelope,
    template: 'receipt_rejected',
    data: { reason: 'Monto distinto', uploadUrl: 'https://app.test/pay' },
  },
  {
    ...envelope,
    template: 'admin_new_receipt',
    data: {
      uploaderName: 'Sofía',
      runners: [
        { name: 'Sofía', distance: '5K' },
        { name: 'Mateo', distance: '3K' },
      ],
      amountCents: 24690,
      concept: 'CATARINOTLON - SOFIA',
      reviewUrl: 'https://app.test/admin/payments/1',
      uploadedAt: new Date('2026-01-15T18:00:00.000Z'),
    },
  },
  {
    ...envelope,
    template: 'payment_reverted',
    data: {
      reason: 'El depósito no aparece en el banco',
      runners: [
        { name: 'Sofía', distance: '5K' },
        { name: 'Mateo', distance: '3K' },
      ],
      paymentUrl: 'https://app.test/payment',
    },
  },
  {
    ...envelope,
    template: 'admin_payment_reverted',
    data: {
      revertedBy: 'Ana',
      holderName: 'Sofía Ramírez',
      runners: [
        { name: 'Sofía', distance: '5K' },
        { name: 'Mateo', distance: '3K' },
      ],
      amountCents: 24690,
      reason: 'El monto no coincide',
      registrationUrl: 'https://app.test/admin/registrations/1',
    },
  },
  {
    ...envelope,
    template: 'bank_data_changed',
    data: { changedBy: 'Admin', settingsUrl: 'https://app.test/admin/settings' },
  },
  {
    ...envelope,
    template: 'admin_granted',
    data: { grantedBy: 'Owner', signInUrl: 'https://app.test/sign-in' },
  },
];

const confirmed = samples[2] as EmailMessage;
const shirtUpdated = samples[4] as Extract<EmailMessage, { template: 'shirt_name_updated' }>;

describe('renderEmail', () => {
  describe.each(['es', 'en'])('in %s', (locale) => {
    it.each(samples.map((sample) => [sample.template, sample] as const))(
      'renders %s with a subject, HTML, and plain text',
      async (_template, sample) => {
        const email = await renderEmail({ ...sample, locale } as EmailMessage);

        expect(email.subject.length).toBeGreaterThan(0);
        expect(email.html).toContain('<html');
        expect(email.text.length).toBeGreaterThan(0);
        expect(`${email.subject}${email.text}`).not.toMatch(/catarinot[oó]n/i);
      },
    );
  });

  it('uses the recipient’s locale', async () => {
    const spanish = await renderEmail(samples[0] as EmailMessage);
    const english = await renderEmail({ ...samples[0], locale: 'en' } as EmailMessage);

    expect(spanish.subject).toBe('Confirma tu correo para activar tu cuenta');
    expect(english.subject).toBe('Confirm your email to activate your account');
  });

  it('pads the inbox preview with no invisible characters, which spam filters penalize', async () => {
    const email = await renderEmail(samples[0] as EmailMessage);

    expect(email.html).not.toMatch(/[​-‍﻿]/);
  });

  it('previews the opening paragraph in the inbox, before the ribbon', async () => {
    const email = await renderEmail(samples[0] as EmailMessage);
    const opening = email.html.indexOf('solo falta un paso');

    expect(opening).toBeGreaterThan(-1);
    expect(opening).toBeLessThan(email.html.indexOf('●'));
  });

  it('leaves the decorative ribbon out of the plain-text version', async () => {
    const email = await renderEmail(samples[0] as EmailMessage);

    expect(email.text).not.toContain('●');
  });

  it('says whether a receipt was sent in the morning or the afternoon', async () => {
    const email = await renderEmail(samples[5] as EmailMessage);

    expect(email.text.replace(/[\u00a0\u202f]/g, ' ')).toContain('12:00 p. m.');
  });

  it('links to the action', async () => {
    const email = await renderEmail(samples[0] as EmailMessage);

    expect(email.html).toContain('href="https://app.test/verify"');
  });

  it('escapes an untrusted shirt name', async () => {
    const email = await renderEmail({
      ...shirtUpdated,
      data: { ...shirtUpdated.data, shirtName: '<script>alert(1)</script>' },
    });

    expect(email.html).not.toContain('<script>alert(1)</script>');
    expect(email.html).toContain('&lt;script&gt;');
  });

  it('embeds the ticket QR as an inline image', async () => {
    const email = await renderEmail(confirmed);

    expect(email.html).toContain('src="cid:ticket-qr"');
    expect(email.attachments).toMatchObject([
      { filename: 'ticket-qr.png', contentId: 'ticket-qr', contentType: 'image/png' },
    ]);
    expect(email.attachments[0]?.content.subarray(1, 4).toString()).toBe('PNG');
  });

  it('omits the download guidance when there is no account to download from', async () => {
    const message = confirmed as Extract<EmailMessage, { template: 'registration_confirmed' }>;

    const email = await renderEmail({
      ...message,
      data: { ...message.data, accountUrl: null },
    });

    expect(email.html).not.toContain('Descargar boleto');
  });

  it('attaches nothing to any other email', async () => {
    const email = await renderEmail(samples[7] as EmailMessage);

    expect(email.attachments).toEqual([]);
  });

  it('tells a new admin who added them and links to sign in', async () => {
    const email = await renderEmail(
      samples.find((sample) => sample.template === 'admin_granted') as EmailMessage,
    );

    expect(email.subject).toBe('Ya tienes acceso al panel de administración del Catarinotlón');
    expect(email.text).toContain('Owner');
    expect(email.html).toContain('href="https://app.test/sign-in"');
  });

  it('tells the account holder why their payment was reverted and who it affects', async () => {
    const email = await renderEmail(
      samples.find((sample) => sample.template === 'payment_reverted') as EmailMessage,
    );

    expect(email.text).toContain('El depósito no aparece en el banco');
    expect(email.text).toContain('Sofía (5K)');
    expect(email.text).toContain('Mateo (3K)');
    expect(email.html).toContain('href="https://app.test/payment"');
  });

  it('tells the other admins who reverted which payment and why', async () => {
    const email = await renderEmail(
      samples.find((sample) => sample.template === 'admin_payment_reverted') as EmailMessage,
    );

    expect(email.subject).toContain('Sofía Ramírez');
    expect(email.text).toContain('Ana');
    expect(email.text).toContain('El monto no coincide');
    expect(email.text).toContain('$246.90');
    expect(email.html).toContain('href="https://app.test/admin/registrations/1"');
  });

  it('formats the amount as currency in the recipient’s locale', async () => {
    const email = await renderEmail(samples[5] as EmailMessage);

    expect(email.text).toContain('$123.45');
  });

  it.each([
    [3, 'es', 'Faltan 3 días para tu carrera'],
    [1, 'es', 'Tu carrera es mañana'],
    [3, 'en', 'Your race is in 3 days'],
    [1, 'en', 'Your race is tomorrow'],
  ] as const)(
    'the %i-day reminder in %s says how soon the race is',
    async (daysLeft, locale, subject) => {
      const email = await renderEmail({
        ...envelope,
        locale,
        template: 'race_reminder',
        data: {
          runnerName: 'Sofía',
          distance: '5K',
          bibNumber: '48213',
          accountUrl: 'https://app.test/account',
          daysLeft,
        },
      });

      expect(email.subject).toBe(subject);
    },
  );
});
