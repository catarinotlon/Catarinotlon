/**
 * How the bib numbers are laid out on letter paper.
 *
 * @remarks
 * `full`: one bib per letter sheet. `half`: two bibs per letter sheet, one on
 * each half-letter half.
 */
export type BibLayout = 'full' | 'half';

/** Every layout, for validation at the edges. */
export const BIB_LAYOUTS: readonly BibLayout[] = ['full', 'half'];

/** A bib number to print: the number and the distance shown beside it. */
export interface PrintableBib {
  /** The five-digit bib number. */
  readonly bibNumber: string;
  /** The race distance, `3K` or `5K`. */
  readonly distance: string;
}

const BIBS_PER_SHEET: Readonly<Record<BibLayout, number>> = { full: 1, half: 2 };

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
 * Counts the letter sheets a print needs.
 *
 * @param count - How many bibs will be printed.
 * @param layout - One or two bibs per sheet.
 * @returns The number of letter sheets.
 */
export function sheetsFor(count: number, layout: BibLayout): number {
  return Math.ceil(count / BIBS_PER_SHEET[layout]);
}
