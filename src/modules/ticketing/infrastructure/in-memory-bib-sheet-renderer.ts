import type { BibSheetDocument, BibSheetRenderer } from '../application/ports/bib-sheet-renderer';

/** {@link BibSheetRenderer} double that records what it was asked to render. */
export class InMemoryBibSheetRenderer implements BibSheetRenderer {
  /** The documents rendered so far. */
  readonly rendered: BibSheetDocument[] = [];

  async render(document: BibSheetDocument): Promise<Uint8Array> {
    this.rendered.push(document);
    return new TextEncoder().encode('%PDF-double');
  }
}
