import { inflateSync } from 'node:zlib';

import { describe, expect, it } from 'vitest';

import type { PrintableBib } from '../domain/bib-sheet';
import { bibBandOffset, bibCornerInset, bibSheetGeometry } from './bib-sheet-geometry';
import { ReactPdfBibSheetRenderer } from './react-pdf-bib-sheet-renderer';

const bibs: PrintableBib[] = [
  { bibNumber: '20000', distance: '3K' },
  { bibNumber: '48213', distance: '5K' },
  { bibNumber: '99999', distance: '5K' },
];

const raw = (bytes: Uint8Array) => new TextDecoder('latin1').decode(bytes);
const pageBoxes = (pdf: string) =>
  [...pdf.matchAll(/\/Type\s*\/Page\b[^]*?\/MediaBox\s*\[([^\]]+)\]/g)].map((match) =>
    match[1]!.trim().split(/\s+/).map(Number),
  );

/** Every content stream of the PDF, inflated. */
const drawing = (bytes: Uint8Array) => {
  const pdf = Buffer.from(bytes);
  const streams: string[] = [];
  let at = 0;
  for (;;) {
    const start = pdf.indexOf('stream', at);
    if (start < 0) break;
    const body = start + (pdf[start + 6] === 0x0d ? 8 : 7);
    const end = pdf.indexOf('endstream', body);
    try {
      streams.push(inflateSync(pdf.subarray(body, end)).toString('latin1'));
    } catch {
      // Not a deflated stream (fonts, images): nothing drawn there.
    }
    at = end + 9;
  }
  return streams.join('\n');
};
/** The stroke color of the hole marks, a faint #4E4E54 on the black bib, as PDF operands. */
const HOLE_MARK_STROKE = /0\.3058\d* 0\.3058\d* 0\.3294\d* SCN/g;

describe('ReactPdfBibSheetRenderer', () => {
  it('prints one bib per landscape letter sheet', async () => {
    const pdf = raw(await new ReactPdfBibSheetRenderer().render({ layout: 'full', bibs }));

    expect(pdf.startsWith('%PDF-')).toBe(true);
    expect(pageBoxes(pdf)).toEqual([
      [0, 0, 792, 612],
      [0, 0, 792, 612],
      [0, 0, 792, 612],
    ]);
  }, 30_000);

  it('prints two half-letter bibs per portrait letter sheet', async () => {
    const pdf = raw(await new ReactPdfBibSheetRenderer().render({ layout: 'half', bibs }));

    expect(pageBoxes(pdf)).toEqual([
      [0, 0, 612, 792],
      [0, 0, 612, 792],
    ]);
  }, 30_000);

  it('prints four half-letter bibs per landscape tabloid sheet', async () => {
    const five = [
      ...bibs,
      { bibNumber: '30000', distance: '3K' },
      { bibNumber: '30001', distance: '3K' },
    ];
    const pdf = raw(await new ReactPdfBibSheetRenderer().render({ layout: 'tabloid', bibs: five }));

    expect(pageBoxes(pdf)).toEqual([
      [0, 0, 1224, 792],
      [0, 0, 1224, 792],
    ]);
  }, 30_000);

  it.each(['full', 'half', 'tabloid'] as const)(
    'marks where the four safety-pin holes go on every %s bib',
    async (layout) => {
      const pdf = drawing(await new ReactPdfBibSheetRenderer().render({ layout, bibs }));

      expect(pdf.match(HOLE_MARK_STROKE)).toHaveLength(bibs.length * 4);
    },
    30_000,
  );

  it('moves the header down and the ribbon up toward the number', async () => {
    const pdf = drawing(
      await new ReactPdfBibSheetRenderer().render({ layout: 'half', bibs: bibs.slice(0, 1) }),
    );
    const { bib } = bibSheetGeometry('half');
    const unit = bib.width / 100;
    const offset = bibBandOffset(bib);
    const inset = bibCornerInset(bib);
    // Each box is placed with a translation, relative to the bib.
    const placed = [...pdf.matchAll(/1 0 0 1 ([\d.]+) ([\d.]+) cm/g)].map((m) => [
      Number(m[1]),
      Number(m[2]),
    ]);
    const at = (x: number, y: number) =>
      placed.some(([px, py]) => Math.abs(px! - x) < 0.01 && Math.abs(py! - y) < 0.01);

    expect(at(inset, 4.4 * unit + offset)).toBe(true);
    expect(at(inset, bib.height - 4.4 * unit - 2.2 * unit - offset)).toBe(true);
  }, 30_000);

  it('sets the number in the same typeface as the bib on the site', async () => {
    const pdf = raw(await new ReactPdfBibSheetRenderer().render({ layout: 'full', bibs }));

    expect(pdf).toContain('BarlowCondensed-ExtraBold');
    expect(pdf).toContain('BarlowCondensed-BlackItalic');
  }, 30_000);
});
