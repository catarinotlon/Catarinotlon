import { describe, expect, it } from 'vitest';

import { parseBibSheetRequest } from './bib-sheet-request';

const ID = '7f1c2d3e-0000-4000-8000-000000000001';

describe('parseBibSheetRequest', () => {
  it('reads a print of the paid runners', () => {
    expect(parseBibSheetRequest({ layout: 'full', scope: 'paid' })).toEqual({
      layout: 'full',
      selection: { scope: 'paid' },
    });
  });

  it('reads a print of every runner', () => {
    expect(parseBibSheetRequest({ layout: 'half', scope: 'all' })).toEqual({
      layout: 'half',
      selection: { scope: 'all' },
    });
  });

  it('reads a print of four bibs per tabloid sheet', () => {
    expect(parseBibSheetRequest({ layout: 'tabloid', scope: 'paid' })).toEqual({
      layout: 'tabloid',
      selection: { scope: 'paid' },
    });
  });

  it('reads the runners the admin picked', () => {
    expect(parseBibSheetRequest({ layout: 'half', scope: 'custom', ids: [ID] })).toEqual({
      layout: 'half',
      selection: { scope: 'custom', registrationIds: [ID] },
    });
  });

  it.each([
    ['an unknown layout', { layout: 'a4', scope: 'all' }],
    ['an unknown scope', { layout: 'full', scope: 'unpaid' }],
    ['a custom print without runners', { layout: 'full', scope: 'custom' }],
    ['a picked runner that is not a UUID', { layout: 'full', scope: 'custom', ids: ['1'] }],
    ['no body', null],
  ])('refuses %s', (_case, body) => {
    expect(parseBibSheetRequest(body)).toBeNull();
  });
});
