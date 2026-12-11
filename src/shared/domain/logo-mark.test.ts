import { describe, expect, it } from 'vitest';

import { LOGO_MARK_VIEW_BOX, logoMarkShapes } from './logo-mark';

const palette = { line: 'white', red: 'red', ink: 'black' };

describe('logoMarkShapes', () => {
  const shapes = logoMarkShapes(palette);
  const part = (name: string) => shapes.filter((shape) => shape.part === name);

  it('draws the two antennas from the head in the line color', () => {
    const [antennas] = part('antennas');

    expect(antennas).toMatchObject({ kind: 'path', stroke: 'white' });
    expect(antennas?.kind === 'path' && antennas.d.match(/M/g)).toHaveLength(2);
  });

  it('paints the head in the line color and the body in red', () => {
    expect(part('head')).toEqual([expect.objectContaining({ kind: 'ellipse', fill: 'white' })]);
    expect(part('body')).toEqual([expect.objectContaining({ kind: 'circle', fill: 'red' })]);
  });

  it('puts four ink spots and the wing line on the body', () => {
    expect(part('spot')).toHaveLength(4);
    expect(part('spot').every((spot) => spot.kind === 'circle' && spot.fill === 'black')).toBe(
      true,
    );
    expect(part('wings')).toEqual([expect.objectContaining({ stroke: 'black' })]);
  });

  it('adds the speed lines, one of them red', () => {
    expect(part('speed').map((line) => line.kind === 'path' && line.stroke)).toEqual([
      'white',
      'red',
    ]);
  });

  it('fits the drawing in a 120 × 64 box', () => {
    expect(LOGO_MARK_VIEW_BOX).toEqual({ width: 120, height: 64 });
  });
});
