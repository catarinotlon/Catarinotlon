import type { BibLayout } from '../domain/bib-sheet';

/** A width and a height, in PDF points. */
export interface Size {
  /** Width in points. */
  readonly width: number;
  /** Height in points. */
  readonly height: number;
}

/** A dashed line to cut along, from one edge of the sheet to the other, in points. */
export interface CutLine {
  /** Start, from the left edge. */
  readonly x1: number;
  /** Start, from the top edge. */
  readonly y1: number;
  /** End, from the left edge. */
  readonly x2: number;
  /** End, from the top edge. */
  readonly y2: number;
}

/** Where a bib goes on the sheet and how large it is drawn. */
export interface BibSheetGeometry {
  /** The paper, as `@react-pdf/renderer` names it. */
  readonly paper: 'LETTER' | 'TABLOID';
  /** How the sheet is turned. */
  readonly orientation: 'landscape' | 'portrait';
  /**
   * The lines that separate the slots. Slots fill the sheet left to right,
   * then top to bottom.
   */
  readonly cutLines: readonly CutLine[];
  /** The part of the sheet each bib owns: the whole sheet, a half, or a quarter. */
  readonly slot: Size;
  /** The bib, centered in its slot. */
  readonly bib: Size;
}

/** Letter paper in points (8.5 × 11 in). */
const LETTER = { short: 612, long: 792 };
/** A half-letter slot, turned landscape (8.5 × 5.5 in). */
const HALF_LETTER = { width: LETTER.short, height: LETTER.long / 2 };
/** A quarter inch: what most printers can reach, and room to cut. */
const MARGIN = 18;
/** The bib's side padding, as a share of its width (as on the site). */
const SIDE_PADDING = 0.053;
/**
 * The advance of the widest digit ("4") of Barlow Condensed ExtraBold, in em.
 * Sizing for five of them keeps every five-digit number inside the bib.
 */
export const WIDEST_DIGIT_EM = 0.508;

const fill = (slot: Size): Size => ({
  width: slot.width - MARGIN * 2,
  height: slot.height - MARGIN * 2,
});

/**
 * Lays out a bib print.
 *
 * @remarks
 * Each bib fills its slot except for a quarter-inch margin: one bib per
 * landscape letter sheet; two per portrait letter sheet, one on each
 * half-letter half; or four per landscape tabloid sheet (11 × 17 in), two by
 * two, each on a half-letter quarter. Slots are separated by cut lines.
 *
 * @param layout - One, two, or four bibs per sheet.
 * @returns The paper, its orientation, the cut lines, the slot, and the bib size.
 */
export function bibSheetGeometry(layout: BibLayout): BibSheetGeometry {
  if (layout === 'full') {
    const slot = { width: LETTER.long, height: LETTER.short };
    return { paper: 'LETTER', orientation: 'landscape', cutLines: [], slot, bib: fill(slot) };
  }
  const slot = HALF_LETTER;
  const across = { x1: 0, y1: slot.height, x2: slot.width, y2: slot.height };
  if (layout === 'half') {
    return { paper: 'LETTER', orientation: 'portrait', cutLines: [across], slot, bib: fill(slot) };
  }
  return {
    paper: 'TABLOID',
    orientation: 'landscape',
    cutLines: [
      { ...across, x2: slot.width * 2 },
      { x1: slot.width, y1: 0, x2: slot.width, y2: slot.height * 2 },
    ],
    slot,
    bib: fill(slot),
  };
}

/**
 * The font size of the bib number: as large as the widest five-digit number
 * allows inside the bib's padding.
 *
 * @param bib - The bib's size.
 * @returns The font size in points.
 */
export function bibNumberSize(bib: Size): number {
  return Math.floor((bib.width * (1 - SIDE_PADDING * 2)) / (WIDEST_DIGIT_EM * 5));
}

/**
 * The corner radius of a printed bib: a little rounder than the bib on the
 * site (5% of its width instead of 3.5%), which reads better on paper.
 *
 * @param bib - The bib's size.
 * @returns The radius in points.
 */
export function bibCornerRadius(bib: Size): number {
  return bib.width * 0.05;
}
