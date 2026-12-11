import { describe, expect, it } from 'vitest';

import type { PrintableBib } from '../domain/bib-sheet';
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

  it('sets the number in the same typeface as the bib on the site', async () => {
    const pdf = raw(await new ReactPdfBibSheetRenderer().render({ layout: 'full', bibs }));

    expect(pdf).toContain('BarlowCondensed-ExtraBold');
    expect(pdf).toContain('BarlowCondensed-BlackItalic');
  }, 30_000);
});
