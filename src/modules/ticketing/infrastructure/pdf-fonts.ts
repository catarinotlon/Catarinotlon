import path from 'node:path';

import { Font } from '@react-pdf/renderer';

const ASSETS = path.join(process.cwd(), 'src/modules/ticketing/infrastructure/pdf-assets');

/**
 * The absolute path of a file in the PDF assets folder.
 *
 * @param parts - The path inside `pdf-assets`.
 * @returns The absolute path.
 */
export const pdfAsset = (...parts: string[]): string => path.join(ASSETS, ...parts);

Font.register({
  family: 'Barlow Condensed',
  fonts: [
    {
      src: pdfAsset('fonts', 'BarlowCondensed-BlackItalic.ttf'),
      fontWeight: 900,
      fontStyle: 'italic',
    },
    { src: pdfAsset('fonts', 'BarlowCondensed-ExtraBold.ttf'), fontWeight: 800 },
    { src: pdfAsset('fonts', 'BarlowCondensed-Bold.ttf'), fontWeight: 700 },
  ],
});
Font.register({
  family: 'Barlow',
  fonts: [
    { src: pdfAsset('fonts', 'Barlow-Regular.ttf'), fontWeight: 400 },
    { src: pdfAsset('fonts', 'Barlow-Bold.ttf'), fontWeight: 700 },
  ],
});
