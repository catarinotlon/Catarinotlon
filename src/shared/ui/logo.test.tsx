import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

import { LOGO_MARK_VIEW_BOX, logoMarkShapes } from '@/shared/domain/logo-mark';

import { Logo } from './logo';

const attributes = (tag: string) =>
  Object.fromEntries(
    [...tag.matchAll(/([\w-]+)="([^"]*)"/g)].map(([, name, value]) => [name, value]),
  );

describe('Logo', () => {
  const markup = renderToStaticMarkup(<Logo />);
  const drawn = [...markup.matchAll(/<(path|ellipse|circle)\b([^>]*)\/?>/g)].map(
    ([, kind, rest]) => ({ kind, ...attributes(rest ?? '') }),
  );

  it('draws the same shapes as the printed bib numbers, in the same order', () => {
    const expected = logoMarkShapes({
      line: 'currentColor',
      red: 'var(--primary)',
      ink: 'var(--ink)',
    }).map((shape) => {
      const { kind, part, ...rest } = shape;
      const renamed = Object.fromEntries(
        Object.entries(rest).map(([name, value]) => [
          name === 'strokeWidth' ? 'stroke-width' : name,
          String(value),
        ]),
      );
      return { kind, 'data-part': part, ...renamed };
    });

    expect(drawn).toEqual(expected);
  });

  it('uses the same drawing box', () => {
    expect(markup).toContain(
      `viewBox="0 0 ${LOGO_MARK_VIEW_BOX.width} ${LOGO_MARK_VIEW_BOX.height}"`,
    );
  });
});
