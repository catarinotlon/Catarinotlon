import {
  Circle,
  Document,
  Ellipse,
  Line,
  Page,
  Path,
  Rect,
  renderToBuffer,
  Svg,
  Text,
  View,
} from '@react-pdf/renderer';

import { LOGO_MARK_VIEW_BOX, logoMarkShapes } from '@/shared/domain/logo-mark';

import type { BibSheetDocument, BibSheetRenderer } from '../application/ports/bib-sheet-renderer';
import { bibsPerSheet, type BibLayout, type PrintableBib } from '../domain/bib-sheet';
import { bibCornerRadius, bibNumberSize, bibSheetGeometry, type Size } from './bib-sheet-geometry';
import './pdf-fonts';

const INK = '#121212';
const RED = '#D42016';
const WHITE = '#FFFFFF';
const ACCENT = '#FF5A4D';
const CUT_LINE = '#9A9AA0';

const MARK_SHAPES = logoMarkShapes({ line: WHITE, red: RED, ink: INK });

/** The site's logo mark: the ladybug with its antennas and speed lines. */
function LogoMark({ height }: { height: number }) {
  const { width: boxWidth, height: boxHeight } = LOGO_MARK_VIEW_BOX;
  return (
    <Svg
      width={(height * boxWidth) / boxHeight}
      height={height}
      viewBox={`0 0 ${boxWidth} ${boxHeight}`}
    >
      {MARK_SHAPES.map((shape, index) => {
        if (shape.kind === 'path') {
          return (
            <Path
              key={index}
              d={shape.d}
              stroke={shape.stroke}
              strokeWidth={shape.strokeWidth}
              strokeLinecap="round"
              fill="none"
            />
          );
        }
        if (shape.kind === 'ellipse') {
          const { cx, cy, rx, ry, fill } = shape;
          return <Ellipse key={index} cx={cx} cy={cy} rx={rx} ry={ry} fill={fill} />;
        }
        const { cx, cy, r, fill } = shape;
        return <Circle key={index} cx={cx} cy={cy} r={r} fill={fill} />;
      })}
    </Svg>
  );
}

/** The red ribbon strip with black dots, from the medal. */
function Ribbon({ width, unit }: { width: number; unit: number }) {
  const height = 2.2 * unit;
  const step = 2.2 * unit;
  const count = Math.floor(width / step);
  const start = (width - count * step) / 2 + step / 2;
  return (
    <Svg width={width} height={height}>
      <Rect x={0} y={0} width={width} height={height} rx={height / 2} ry={height / 2} fill={RED} />
      {Array.from({ length: count }, (_, index) => (
        <Circle key={index} cx={start + index * step} cy={height / 2} r={0.47 * unit} fill={INK} />
      ))}
    </Svg>
  );
}

/**
 * One bib, drawn like the site's `RaceBib`: every size is a share of its width,
 * and the number is as large as the widest number allows.
 */
function Bib({ bib, size }: { bib: PrintableBib; size: Size }) {
  const { width, height } = size;
  const unit = width / 100;
  const numberSize = bibNumberSize(size);
  const padX = 5.3 * unit;
  const inner = width - padX * 2;
  const heading = {
    fontFamily: 'Barlow Condensed',
    fontWeight: 900,
    fontStyle: 'italic',
    textTransform: 'uppercase',
    lineHeight: 1,
  } as const;

  return (
    <View
      style={{
        width,
        height,
        paddingHorizontal: padX,
        paddingVertical: 4.4 * unit,
        borderRadius: bibCornerRadius(size),
        backgroundColor: INK,
        color: WHITE,
      }}
    >
      <View
        style={{
          width: inner,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <LogoMark height={6.3 * unit} />
          <Text style={{ ...heading, fontSize: 5.6 * unit, marginLeft: 2 * unit }}>
            CATARINOTLÓN <Text style={{ color: ACCENT }}>2026</Text>
          </Text>
        </View>
        <View
          style={{
            borderWidth: 0.5 * unit,
            borderColor: WHITE,
            borderRadius: 10 * unit,
            paddingHorizontal: 2.8 * unit,
            paddingVertical: 0.6 * unit,
          }}
        >
          <Text style={{ ...heading, fontSize: 4.7 * unit }}>{bib.distance}</Text>
        </View>
      </View>
      <View style={{ width: inner, flexGrow: 1, alignItems: 'center', justifyContent: 'center' }}>
        <Text
          style={{
            fontFamily: 'Barlow Condensed',
            fontWeight: 800,
            fontSize: numberSize,
            lineHeight: 1,
            letterSpacing: -0.01 * numberSize,
          }}
        >
          {bib.bibNumber}
        </Text>
      </View>
      <Ribbon width={inner} unit={unit} />
    </View>
  );
}

/** One sheet with its bibs and the dashed lines to cut them apart. */
function Sheet({ layout, bibs }: { layout: BibLayout; bibs: readonly PrintableBib[] }) {
  const geometry = bibSheetGeometry(layout);
  const slot = {
    width: geometry.slot.width,
    height: geometry.slot.height,
    alignItems: 'center',
    justifyContent: 'center',
  } as const;
  return (
    <Page
      size={geometry.paper}
      orientation={geometry.orientation}
      style={{ flexDirection: 'row', flexWrap: 'wrap', backgroundColor: WHITE }}
    >
      {bibs.map((bib) => (
        <View key={bib.bibNumber} style={slot}>
          <Bib bib={bib} size={geometry.bib} />
        </View>
      ))}
      {geometry.cutLines.map((line) => (
        <Svg
          key={`${line.x1},${line.y1}`}
          width={Math.max(line.x2 - line.x1, 1)}
          height={Math.max(line.y2 - line.y1, 1)}
          style={{ position: 'absolute', top: line.y1, left: line.x1 }}
        >
          <Line
            x1={line.x1 === line.x2 ? 0.5 : 0}
            y1={line.y1 === line.y2 ? 0.5 : 0}
            x2={line.x1 === line.x2 ? 0.5 : line.x2 - line.x1}
            y2={line.y1 === line.y2 ? 0.5 : line.y2 - line.y1}
            stroke={CUT_LINE}
            strokeWidth={0.75}
            strokeDasharray="6 4"
          />
        </Svg>
      ))}
    </Page>
  );
}

function chunks<T>(items: readonly T[], size: number): T[][] {
  const result: T[][] = [];
  for (let index = 0; index < items.length; index += size) {
    result.push(items.slice(index, index + size));
  }
  return result;
}

/**
 * {@link BibSheetRenderer} adapter backed by `@react-pdf/renderer`.
 *
 * @remarks
 * Draws each bib like the site's race bib (black, the site's logo mark and the
 * event name, the distance in a pill, the number as large as fits, and the
 * dotted red ribbon), filling each slot up to a quarter-inch margin: one per
 * landscape letter sheet, two per portrait letter sheet (one on each
 * half-letter half), or four per landscape tabloid sheet (two by two), with
 * dashed lines to cut along.
 */
export class ReactPdfBibSheetRenderer implements BibSheetRenderer {
  async render(document: BibSheetDocument): Promise<Uint8Array> {
    const buffer = await renderToBuffer(
      <Document title="CATARINOTLÓN 2026">
        {chunks(document.bibs, bibsPerSheet(document.layout)).map((sheet) => (
          <Sheet key={sheet[0]!.bibNumber} layout={document.layout} bibs={sheet} />
        ))}
      </Document>,
    );
    return new Uint8Array(buffer);
  }
}
