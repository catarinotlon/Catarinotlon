/**
 * How the bib numbers are laid out on paper.
 *
 * @remarks
 * `full`: one bib per letter sheet. `half`: two bibs per letter sheet, one on
 * each half-letter half. `tabloid`: four bibs per tabloid ("doble carta",
 * 11 × 17 in) sheet, each on a half-letter quarter.
 */
export type BibLayout = 'full' | 'half' | 'tabloid';

/** Every layout, for validation at the edges. */
export const BIB_LAYOUTS: readonly BibLayout[] = ['full', 'half', 'tabloid'];

/** The paper a bib print uses: letter (8.5 × 11 in) or tabloid (11 × 17 in). */
export type BibPaper = 'letter' | 'tabloid';

/** A bib number to print: the number and the distance shown beside it. */
export interface PrintableBib {
  /** The five-digit bib number. */
  readonly bibNumber: string;
  /** The race distance, `3K` or `5K`. */
  readonly distance: string;
}

const BIBS_PER_SHEET: Readonly<Record<BibLayout, number>> = { full: 1, half: 2, tabloid: 4 };

/**
 * Orders bibs the way they come out of the printer.
 *
 * @remarks
 * Every 3K comes before the 5K, and each distance goes from the lowest
 * number up, so the printed stack can be handed out by distance.
 *
 * @param bibs - The bibs, with any other data they carry.
 * @returns A new, ordered array; the input is not changed.
 */
export function orderBibs<T extends PrintableBib>(bibs: readonly T[]): T[] {
  return [...bibs].sort(
    (a, b) => a.distance.localeCompare(b.distance) || Number(a.bibNumber) - Number(b.bibNumber),
  );
}

/**
 * Counts the sheets a print needs, on the paper its layout uses.
 *
 * @param count - How many bibs will be printed.
 * @param layout - One, two, or four bibs per sheet.
 * @returns The number of sheets.
 */
export function sheetsFor(count: number, layout: BibLayout): number {
  return Math.ceil(count / bibsPerSheet(layout));
}

/**
 * How many bibs fit on one sheet of a layout.
 *
 * @param layout - The layout.
 * @returns One for `full`, two for `half`, four for `tabloid`.
 */
export function bibsPerSheet(layout: BibLayout): number {
  return BIBS_PER_SHEET[layout];
}

/**
 * The paper a layout prints on.
 *
 * @param layout - One, two, or four bibs per sheet.
 * @returns `tabloid` for four per sheet, `letter` otherwise.
 */
export function paperFor(layout: BibLayout): BibPaper {
  return layout === 'tabloid' ? 'tabloid' : 'letter';
}
