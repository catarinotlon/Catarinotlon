import { describe, expect, it } from 'vitest';

import {
  bibCornerRadius,
  bibNumberSize,
  bibSheetGeometry,
  WIDEST_DIGIT_EM,
} from './bib-sheet-geometry';

const QUARTER_INCH = 18;

describe('bibSheetGeometry', () => {
  it('fills a landscape letter sheet, leaving only a quarter inch around the bib', () => {
    expect(bibSheetGeometry('full')).toEqual({
      paper: 'LETTER',
      orientation: 'landscape',
      cutLines: [],
      slot: { width: 792, height: 612 },
      bib: { width: 792 - QUARTER_INCH * 2, height: 612 - QUARTER_INCH * 2 },
    });
  });

  it('fills each half-letter half of a portrait sheet the same way', () => {
    expect(bibSheetGeometry('half')).toEqual({
      paper: 'LETTER',
      orientation: 'portrait',
      cutLines: [{ x1: 0, y1: 396, x2: 612, y2: 396 }],
      slot: { width: 612, height: 396 },
      bib: { width: 612 - QUARTER_INCH * 2, height: 396 - QUARTER_INCH * 2 },
    });
  });

  it('puts four half-letter bibs on a landscape tabloid sheet, two by two', () => {
    expect(bibSheetGeometry('tabloid')).toEqual({
      paper: 'TABLOID',
      orientation: 'landscape',
      cutLines: [
        { x1: 0, y1: 396, x2: 1224, y2: 396 },
        { x1: 612, y1: 0, x2: 612, y2: 792 },
      ],
      slot: { width: 612, height: 396 },
      bib: { width: 612 - QUARTER_INCH * 2, height: 396 - QUARTER_INCH * 2 },
    });
  });
});

describe('bibNumberSize', () => {
  it.each(['full', 'half', 'tabloid'] as const)(
    'keeps the widest five-digit number inside the %s bib',
    (layout) => {
      const { bib } = bibSheetGeometry(layout);
      const size = bibNumberSize(bib);

      expect(size * WIDEST_DIGIT_EM * 5).toBeLessThanOrEqual(bib.width * (1 - 2 * 0.053));
      expect(size).toBeLessThan(bib.height * 0.75);
    },
  );

  it('makes the number as large as the bib allows', () => {
    const { bib } = bibSheetGeometry('half');

    expect(bibNumberSize(bib) * WIDEST_DIGIT_EM * 5).toBeGreaterThan(bib.width * 0.85);
  });
});

describe('bibCornerRadius', () => {
  it('rounds the corners a little more than the bib on the site', () => {
    const { bib } = bibSheetGeometry('full');

    expect(bibCornerRadius(bib)).toBe(bib.width * 0.05);
  });
});
