import type { BibLayout, PrintableBib } from '../../domain/bib-sheet';

/** What a bib print contains: the layout and the bibs, already in print order. */
export interface BibSheetDocument {
  /** One or two bibs per letter sheet, or four per tabloid sheet. */
  readonly layout: BibLayout;
  /** The bibs to print, in order. Never empty. */
  readonly bibs: readonly PrintableBib[];
}

/**
 * Renders bib numbers as a printable PDF, on letter or tabloid paper as the layout says.
 *
 * @example
 * ```ts
 * const bytes = await renderer.render({ layout: 'half', bibs });
 * ```
 */
export interface BibSheetRenderer {
  /**
   * Renders the bibs.
   *
   * @param document - The layout and the bibs.
   * @returns The PDF bytes.
   */
  render(document: BibSheetDocument): Promise<Uint8Array>;
}
