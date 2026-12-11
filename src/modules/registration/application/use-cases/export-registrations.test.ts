import { beforeEach, describe, expect, it } from 'vitest';

import type { BibNumber } from '../../domain/bib-number';
import { createRegistration, type Registration } from '../../domain/registration';
import type { RunnerSelection } from '../../domain/runner-selection';
import type { ShirtName } from '../../domain/shirt-name';
import { InMemoryRegistrationRepository } from '../../infrastructure/in-memory-registration-repository';
import { exportRegistrations } from './export-registrations';

const NOW = new Date('2026-06-01T12:00:00.000Z');

const runner = (
  id: string,
  bib: string,
  shirtSize: string,
  status: Registration['status'],
): Registration => ({
  ...createRegistration({
    id,
    ownerId: 'owner',
    runnerName: `Runner ${id}`,
    distance: '5K',
    shirtSize,
    shirtName: id.toUpperCase() as ShirtName,
    bibNumber: bib as BibNumber,
    feeCents: 10000,
    locale: 'es',
    createdAt: NOW,
  }),
  status,
});

const labels = {
  registrations: {
    bibNumber: 'Bib',
    runnerName: 'Name',
    distance: 'Distance',
    shirtSize: 'Size',
    shirtName: 'Shirt',
    status: 'Status',
  },
  shirts: { shirtSize: 'Size', shirtName: 'Shirt', runnerName: 'Name' },
  statuses: { confirmed: 'Paid', payment_in_review: 'In review', pending_payment: 'Pending' },
};

describe('exportRegistrations', () => {
  let registrations: InMemoryRegistrationRepository;

  const exported = (kind: 'registrations' | 'shirts', selection: RunnerSelection) =>
    exportRegistrations(
      { registrations, shirtSizes: { read: async () => ['size-b', 'size-a'] } },
      { kind, selection, labels },
    );
  const names = (csv: string) =>
    csv
      .trimEnd()
      .split('\r\n')
      .slice(1)
      .map((row) => row.split(',').find((cell) => cell.startsWith('Runner')));

  beforeEach(async () => {
    registrations = new InMemoryRegistrationRepository();
    await registrations.insert(runner('paid', '10001', 'size-a', 'confirmed'));
    await registrations.insert(runner('pending', '10002', 'size-b', 'pending_payment'));
    await registrations.insert(runner('review', '10003', 'size-a', 'payment_in_review'));
  });

  it('exports only the paid runners when asked for them', async () => {
    const result = await exported('registrations', { scope: 'paid' });

    expect(result.ok && names(result.value)).toEqual(['Runner paid']);
  });

  it('exports every runner, with each status in words', async () => {
    const result = await exported('registrations', { scope: 'all' });

    expect(result.ok && result.value).toContain('10002,Runner pending,5K,size-b,PENDING,Pending');
    expect(result.ok && names(result.value)).toHaveLength(3);
  });

  it('exports the picked runners for the printer, in the order of the sizes on offer', async () => {
    const result = await exported('shirts', {
      scope: 'custom',
      registrationIds: ['review', 'pending'],
    });

    expect(result.ok && result.value).toBe(
      'Size,Shirt,Name\r\nsize-b,PENDING,Runner pending\r\nsize-a,REVIEW,Runner review\r\n',
    );
  });

  it('refuses an export with no runner in it', async () => {
    await registrations.softDelete('pending', 'owner');

    const result = await exported('shirts', { scope: 'custom', registrationIds: ['pending'] });

    expect(result).toEqual({ ok: false, error: { code: 'registration.nothing_to_export' } });
  });
});
