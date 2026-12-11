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

/** A point on the bib, in points from its top-left corner. */
export interface Point {
  /** From the left edge. */
  readonly x: number;
  /** From the top edge. */
  readonly y: number;
}

/** Where the safety-pin holes go on a bib. */
export interface BibHoles {
  /** The radius of each hole, in points. */
  readonly radius: number;
  /** The centers: top left, top right, bottom left, bottom right. */
  readonly centers: readonly Point[];
}

/** One millimeter in points. */
const MM = 72 / 25.4;
/** The organizer's hole punch: 6.5 mm across. */
const HOLE_DIAMETER = 6.5 * MM;
/** How far the hole's edge sits from the bib's edges. */
const HOLE_GAP = 7 * MM;
/** The room kept between a hole and anything printed near it. */
const HOLE_CLEARANCE = 2 * MM;

/**
 * Where the organizer punches the safety-pin holes on a printed bib.
 *
 * @remarks
 * The punch makes 6.5 mm holes, one in each corner, with their edge 7 mm in
 * from both edges of the bib. These are physical sizes: they stay the same
 * whatever the layout.
 *
 * @param bib - The bib's size.
 * @returns The hole radius and the four centers, relative to the bib.
 */
export function bibHoles(bib: Size): BibHoles {
  const radius = HOLE_DIAMETER / 2;
  const offset = HOLE_GAP + radius;
  const right = bib.width - offset;
  const bottom = bib.height - offset;
  return {
    radius,
    centers: [
      { x: offset, y: offset },
      { x: right, y: offset },
      { x: offset, y: bottom },
      { x: right, y: bottom },
    ],
  };
}

/**
 * The side padding of the bib's header and ribbon, which run past the corner
 * holes: wide enough to keep them 2 mm clear of the holes, and never narrower
 * than the bib's usual side padding.
 *
 * @param bib - The bib's size.
 * @returns The padding in points.
 */
export function bibCornerInset(bib: Size): number {
  const hole = HOLE_GAP + HOLE_DIAMETER + HOLE_CLEARANCE;
  return Math.max(bib.width * SIDE_PADDING, hole);
}

/** Barlow Condensed's ascent, in em: where the baseline sits below the top of a text box. */
const BARLOW_CONDENSED_ASCENT = 1;
/** Barlow Condensed's cap height, in em: the height of capitals and digits. */
const BARLOW_CONDENSED_CAP_HEIGHT = 0.7;

/**
 * How far to lift a line of Barlow Condensed capitals or digits so that they,
 * not their text box, are centered.
 *
 * @remarks
 * In a text box with line height 1, the baseline sits one ascent below the
 * top, so the middle of the capitals falls 0.15 em below the middle of the
 * box. Centering the box (`alignItems: 'center'`) would leave the letters low
 * next to the logo and inside the distance pill.
 *
 * @param fontSize - The font size, in points.
 * @returns The distance to move the text up, in points.
 */
export function capCenterShift(fontSize: number): number {
  return (BARLOW_CONDENSED_ASCENT - BARLOW_CONDENSED_CAP_HEIGHT / 2 - 0.5) * fontSize;
}

/** The width of a half-letter bib, the size the organizer chose the band offset on. */
const HALF_LETTER_BIB_WIDTH = HALF_LETTER.width - MARGIN * 2;
/** How far the header and the ribbon move toward the number on a half-letter bib. */
const HALF_LETTER_BAND_OFFSET = 7 * MM;

/**
 * How far the header moves down and the ribbon moves up, toward the number,
 * from the bib's padding.
 *
 * @remarks
 * The organizer chose 7 mm on a half-letter bib, where the header and the
 * ribbon sat too close to the edges. It grows with the bib like the rest of
 * its drawing, so every layout keeps the same proportions; the number stays
 * where it is.
 *
 * @param bib - The bib's size.
 * @returns The offset in points.
 */
export function bibBandOffset(bib: Size): number {
  return (bib.width * HALF_LETTER_BAND_OFFSET) / HALF_LETTER_BIB_WIDTH;
}
