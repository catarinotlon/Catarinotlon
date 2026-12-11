import { describe, expect, it } from 'vitest';

import { parseRunnerSelection } from './runner-selection-request';

const ID = '7f1c2d3e-0000-4000-8000-000000000001';

describe('parseRunnerSelection', () => {
  it.each(['paid', 'all'] as const)('reads the %s scope', (scope) => {
    expect(parseRunnerSelection({ scope })).toEqual({ scope });
  });

  it('reads the runners the admin picked', () => {
    expect(parseRunnerSelection({ scope: 'custom', ids: [ID] })).toEqual({
      scope: 'custom',
      registrationIds: [ID],
    });
  });

  it('ignores fields that belong to the request around it', () => {
    expect(parseRunnerSelection({ scope: 'paid', layout: 'half' })).toEqual({ scope: 'paid' });
  });

  it.each([
    ['an unknown scope', { scope: 'unpaid' }],
    ['a custom pick without runners', { scope: 'custom' }],
    ['a picked runner that is not a UUID', { scope: 'custom', ids: ['1'] }],
    ['no body', null],
  ])('refuses %s', (_case, body) => {
    expect(parseRunnerSelection(body)).toBeNull();
  });
});
