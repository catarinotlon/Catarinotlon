/** The size of the logo mark's drawing box. */
export const LOGO_MARK_VIEW_BOX = { width: 120, height: 64 } as const;

/** The three colors the logo mark is painted with. */
export interface LogoMarkPalette {
  /** The speed lines, the antennas, and the head: the text color of the surface. */
  readonly line: string;
  /** The body and one speed line: the ladybug red. */
  readonly red: string;
  /** The spots and the wing line on the body. */
  readonly ink: string;
}

/** Which part of the ladybug a shape draws. */
export type LogoMarkPart = 'speed' | 'antennas' | 'head' | 'body' | 'wings' | 'spot';

/** One shape of the logo mark, in the coordinates of {@link LOGO_MARK_VIEW_BOX}. */
export type LogoMarkShape =
  | {
      readonly kind: 'path';
      readonly part: LogoMarkPart;
      readonly d: string;
      readonly stroke: string;
      readonly strokeWidth: number;
    }
  | {
      readonly kind: 'ellipse';
      readonly part: LogoMarkPart;
      readonly cx: number;
      readonly cy: number;
      readonly rx: number;
      readonly ry: number;
      readonly fill: string;
    }
  | {
      readonly kind: 'circle';
      readonly part: LogoMarkPart;
      readonly cx: number;
      readonly cy: number;
      readonly r: number;
      readonly fill: string;
    };

/**
 * The shapes of the Catarinotlón logo mark: the ladybug with its antennas and
 * the speed lines behind it, in drawing order.
 *
 * @remarks
 * One drawing for every surface, so the site's logo, the race bib on the
 * site, and the printed bib numbers show the same ladybug. Paths are meant
 * to be drawn with round line caps.
 *
 * @param palette - The colors of the surface it is drawn on.
 * @returns The shapes, back to front.
 */
export function logoMarkShapes(palette: LogoMarkPalette): LogoMarkShape[] {
  const { line, red, ink } = palette;
  return [
    { kind: 'path', part: 'speed', d: 'M6 20h24M10 44h20', stroke: line, strokeWidth: 4 },
    { kind: 'path', part: 'speed', d: 'M2 32h20', stroke: red, strokeWidth: 4 },
    {
      kind: 'path',
      part: 'antennas',
      d: 'M100 24l11-9M100 40l11 9',
      stroke: line,
      strokeWidth: 3,
    },
    { kind: 'ellipse', part: 'head', cx: 96, cy: 32, rx: 9, ry: 13, fill: line },
    { kind: 'circle', part: 'body', cx: 68, cy: 32, r: 26, fill: red },
    { kind: 'path', part: 'wings', d: 'M42 32h52', stroke: ink, strokeWidth: 3 },
    { kind: 'circle', part: 'spot', cx: 58, cy: 20, r: 5, fill: ink },
    { kind: 'circle', part: 'spot', cx: 78, cy: 20, r: 5, fill: ink },
    { kind: 'circle', part: 'spot', cx: 58, cy: 44, r: 5, fill: ink },
    { kind: 'circle', part: 'spot', cx: 78, cy: 44, r: 5, fill: ink },
  ];
}
