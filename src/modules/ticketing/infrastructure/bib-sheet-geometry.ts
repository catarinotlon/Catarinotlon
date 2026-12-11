import type { BibLayout } from '../domain/bib-sheet';

/** A width and a height, in PDF points. */
export interface Size {
  /** Width in points. */
  readonly width: number;
  /** Height in points. */
  readonly height: number;
}

/** Where a bib goes on the sheet and how large it is drawn. */
export interface BibSheetGeometry {
  /** How the letter sheet is turned. */
  readonly orientation: 'landscape' | 'portrait';
  /** The part of the sheet each bib owns: the whole sheet, or one half. */
  readonly slot: Size;
  /** The bib, centered in its slot. */
  readonly bib: Size;
}

/** Letter paper in points (8.5 × 11 in). */
const LETTER = { short: 612, long: 792 };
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
 * Lays out a bib print on letter paper.
 *
 * @remarks
 * Each bib fills its slot except for a quarter-inch margin: one bib per
 * landscape sheet, or two per portrait sheet, one on each half-letter half.
 *
 * @param layout - One or two bibs per sheet.
 * @returns The sheet orientation, the slot, and the bib size.
 */
export function bibSheetGeometry(layout: BibLayout): BibSheetGeometry {
  const slot =
    layout === 'full'
      ? { width: LETTER.long, height: LETTER.short }
      : { width: LETTER.short, height: LETTER.long / 2 };
  return { orientation: layout === 'full' ? 'landscape' : 'portrait', slot, bib: fill(slot) };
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
