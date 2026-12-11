import { describe, expect, it } from 'vitest';

import { bibsPerSheet, orderBibs, paperFor, sheetsFor } from './bib-sheet';

describe('orderBibs', () => {
  it('puts every 3K before the 5K, each from the lowest number up', () => {
    const ordered = orderBibs([
      { bibNumber: '50000', distance: '5K' },
      { bibNumber: '90000', distance: '3K' },
      { bibNumber: '10000', distance: '5K' },
      { bibNumber: '20000', distance: '3K' },
    ]);

    expect(ordered.map((bib) => `${bib.distance} ${bib.bibNumber}`)).toEqual([
      '3K 20000',
      '3K 90000',
      '5K 10000',
      '5K 50000',
    ]);
  });

  it('keeps the rest of each item and leaves the input untouched', () => {
    const input = [
      { id: 'b', bibNumber: '20000', distance: '3K' },
      { id: 'a', bibNumber: '10000', distance: '3K' },
    ];

    expect(orderBibs(input).map((bib) => bib.id)).toEqual(['a', 'b']);
    expect(input.map((bib) => bib.id)).toEqual(['b', 'a']);
  });
});

describe('sheetsFor', () => {
  it('uses one letter sheet per bib on full pages', () => {
    expect(sheetsFor(3, 'full')).toBe(3);
  });

  it('fits two half-letter bibs on each sheet, rounding up', () => {
    expect(sheetsFor(3, 'half')).toBe(2);
    expect(sheetsFor(4, 'half')).toBe(2);
  });

  it('fits four half-letter bibs on each tabloid sheet, rounding up', () => {
    expect(sheetsFor(4, 'tabloid')).toBe(1);
    expect(sheetsFor(5, 'tabloid')).toBe(2);
  });

  it('needs no sheet for no bibs', () => {
    expect(sheetsFor(0, 'half')).toBe(0);
  });
});

describe('paperFor', () => {
  it('prints one or two per sheet on letter paper', () => {
    expect(paperFor('full')).toBe('letter');
    expect(paperFor('half')).toBe('letter');
  });

  it('prints four per sheet on tabloid (double letter) paper', () => {
    expect(paperFor('tabloid')).toBe('tabloid');
  });
});

describe('bibsPerSheet', () => {
  it('puts one, two, or four bibs on each sheet', () => {
    expect(bibsPerSheet('full')).toBe(1);
    expect(bibsPerSheet('half')).toBe(2);
    expect(bibsPerSheet('tabloid')).toBe(4);
  });
});
