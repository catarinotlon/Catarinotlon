import { describe, expect, it } from 'vitest';

import type { BibNumber } from './bib-number';
import { createRegistration, type Registration } from './registration';
import { selectRegistrations } from './runner-selection';
import type { ShirtName } from './shirt-name';

const NOW = new Date('2026-06-01T12:00:00.000Z');

const registration = (id: string, status: Registration['status']): Registration => ({
  ...createRegistration({
    id,
    ownerId: 'owner',
    runnerName: `Runner ${id}`,
    distance: '5K',
    shirtSize: 'size-a',
    shirtName: id.toUpperCase() as ShirtName,
    bibNumber: '48213' as BibNumber,
    feeCents: 10000,
    locale: 'es',
    createdAt: NOW,
  }),
  status,
});

const all = [
  registration('paid', 'confirmed'),
  registration('review', 'payment_in_review'),
  registration('pending', 'pending_payment'),
];
const ids = (items: readonly Registration[]) => items.map((item) => item.id);

describe('selectRegistrations', () => {
  it('keeps only the runners whose payment is confirmed', () => {
    expect(ids(selectRegistrations(all, { scope: 'paid' }))).toEqual(['paid']);
  });

  it('keeps every runner, paid or not', () => {
    expect(ids(selectRegistrations(all, { scope: 'all' }))).toEqual(['paid', 'review', 'pending']);
  });

  it('keeps the picked runners in their original order and ignores unknown ones', () => {
    const picked = selectRegistrations(all, {
      scope: 'custom',
      registrationIds: ['pending', 'unknown', 'paid'],
    });

    expect(ids(picked)).toEqual(['paid', 'pending']);
  });
});
