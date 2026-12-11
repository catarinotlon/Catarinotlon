import { describe, expect, it } from 'vitest';

import {
  bibCornerInset,
  bibBandOffset,
  bibCornerRadius,
  bibHoles,
  bibNumberSize,
  bibSheetGeometry,
  capCenterShift,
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

const MM = 72 / 25.4;
const LAYOUTS = ['full', 'half', 'tabloid'] as const;

describe('bibHoles', () => {
  it('marks a 6.5 mm hole in each corner, 7 mm in from both edges of the bib', () => {
    const bib = { width: 576, height: 360 };
    const { radius, centers } = bibHoles(bib);
    const offset = 7 * MM + radius;

    expect(radius * 2).toBeCloseTo(6.5 * MM);
    expect(centers).toHaveLength(4);
    for (const [index, expected] of [
      { x: offset, y: offset },
      { x: bib.width - offset, y: offset },
      { x: offset, y: bib.height - offset },
      { x: bib.width - offset, y: bib.height - offset },
    ].entries()) {
      expect(centers[index]!.x).toBeCloseTo(expected.x);
      expect(centers[index]!.y).toBeCloseTo(expected.y);
    }
  });

  it.each(LAYOUTS)('keeps every hole inside the rounded corners of the %s bib', (layout) => {
    const { bib } = bibSheetGeometry(layout);
    const { radius, centers } = bibHoles(bib);
    const corner = bibCornerRadius(bib);
    const [topLeft] = centers;

    expect(Math.hypot(topLeft!.x - corner, topLeft!.y - corner) + radius).toBeLessThan(corner);
  });
});

describe('bibCornerInset', () => {
  it.each(LAYOUTS)(
    'keeps the header and the ribbon 2 mm clear of the holes on the %s bib',
    (layout) => {
      const { bib } = bibSheetGeometry(layout);
      const { radius, centers } = bibHoles(bib);

      expect(bibCornerInset(bib)).toBeGreaterThanOrEqual(centers[0]!.x + radius + 2 * MM - 0.01);
    },
  );

  it('never makes the side padding narrower than on the site', () => {
    const wide = { width: 2000, height: 1500 };

    expect(bibCornerInset(wide)).toBe(wide.width * 0.053);
  });
});

describe('capCenterShift', () => {
  it('lifts capitals and digits so their middle sits at the middle of the text box', () => {
    // Barlow Condensed: the baseline sits 1 em below the top of a line-height-1
    // box and capitals are 0.7 em tall, so their middle is 0.65 em down, not 0.5.
    expect(capCenterShift(100)).toBeCloseTo(15);
    expect(capCenterShift(20)).toBeCloseTo(3);
  });
});

describe('bibBandOffset', () => {
  it('moves the header down and the ribbon up 7 mm on a half-letter bib', () => {
    expect(bibBandOffset(bibSheetGeometry('half').bib)).toBeCloseTo(7 * MM);
    expect(bibBandOffset(bibSheetGeometry('tabloid').bib)).toBeCloseTo(7 * MM);
  });

  it('grows with the bib, like the rest of its drawing', () => {
    const half = bibSheetGeometry('half').bib;
    const full = bibSheetGeometry('full').bib;

    expect(bibBandOffset(full)).toBeCloseTo((7 * MM * full.width) / half.width);
  });
});
