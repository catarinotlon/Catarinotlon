import { beforeEach, describe, expect, it } from 'vitest';

import {
  createRegistration,
  InMemoryRegistrationRepository,
  type BibNumber,
  type Registration,
  type ShirtName,
} from '@/modules/registration';

import { InMemoryBibSheetRenderer } from '../../infrastructure/in-memory-bib-sheet-renderer';
import { printBibSheets, type BibSelection } from './print-bib-sheets';

const NOW = new Date('2026-06-01T12:00:00.000Z');

function registration(
  id: string,
  bibNumber: string,
  distance: '3K' | '5K',
  status: Registration['status'],
): Registration {
  return {
    ...createRegistration({
      id,
      ownerId: 'owner',
      runnerName: `Runner ${id}`,
      distance,
      shirtSize: 'size-a',
      shirtName: id.toUpperCase() as ShirtName,
      bibNumber: bibNumber as BibNumber,
      feeCents: 10000,
      locale: 'es',
      createdAt: NOW,
    }),
    status,
  };
}

describe('printBibSheets', () => {
  let registrations: InMemoryRegistrationRepository;
  let renderer: InMemoryBibSheetRenderer;

  const print = (selection: BibSelection, layout: 'full' | 'half' = 'full') =>
    printBibSheets({ registrations, renderer }, { layout, selection });
  const printed = () => renderer.rendered.at(-1)?.bibs.map((bib) => bib.bibNumber);

  beforeEach(async () => {
    registrations = new InMemoryRegistrationRepository();
    renderer = new InMemoryBibSheetRenderer();
    await registrations.insert(registration('paid-5k', '50000', '5K', 'confirmed'));
    await registrations.insert(registration('review-3k', '30000', '3K', 'payment_in_review'));
    await registrations.insert(registration('pending-5k', '40000', '5K', 'pending_payment'));
    await registrations.insert(registration('paid-3k', '20000', '3K', 'confirmed'));
  });

  it('prints only the paid runners, 3K first and each distance in order', async () => {
    const result = await print({ scope: 'paid' });

    expect(result.ok).toBe(true);
    expect(printed()).toEqual(['20000', '50000']);
  });

  it('prints every active runner, paid or not', async () => {
    await print({ scope: 'all' });

    expect(printed()).toEqual(['20000', '30000', '40000', '50000']);
  });

  it('prints only the runners the admin picked', async () => {
    await print({ scope: 'custom', registrationIds: ['pending-5k', 'paid-3k'] });

    expect(printed()).toEqual(['20000', '40000']);
  });

  it('ignores a picked runner that no longer exists', async () => {
    await registrations.softDelete('pending-5k', 'owner');

    await print({ scope: 'custom', registrationIds: ['pending-5k', 'paid-3k', 'unknown'] });

    expect(printed()).toEqual(['20000']);
  });

  it('passes the layout and only the number and distance to the renderer', async () => {
    const result = await print({ scope: 'paid' }, 'half');

    expect(renderer.rendered).toEqual([
      {
        layout: 'half',
        bibs: [
          { bibNumber: '20000', distance: '3K' },
          { bibNumber: '50000', distance: '5K' },
        ],
      },
    ]);
    expect(result.ok && new TextDecoder().decode(result.value)).toBe('%PDF-double');
  });

  it('refuses to print nothing', async () => {
    const result = await print({ scope: 'custom', registrationIds: [] });

    expect(result).toEqual({ ok: false, error: { code: 'ticketing.no_bibs' } });
    expect(renderer.rendered).toEqual([]);
  });
});
