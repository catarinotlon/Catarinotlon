import { getAdminUser, renderBibSheets } from '@/composition';
import { parseBibSheetRequest } from '@/modules/ticketing/presentation/bib-sheet-request';

export const runtime = 'nodejs';

/**
 * Generates the bib numbers PDF on request, for admins only. It is never stored or logged.
 *
 * @remarks
 * Anyone else gets "not found". A body it cannot read gets 400, and a
 * selection with no active runner gets 422.
 */
export async function POST(request: Request): Promise<Response> {
  const admin = await getAdminUser();
  if (!admin.ok) return new Response(null, { status: 404 });

  const input = parseBibSheetRequest(await request.json().catch(() => null));
  if (!input) return new Response(null, { status: 400 });

  const pdf = await renderBibSheets(input);
  if (!pdf.ok) return new Response(null, { status: 422 });

  return new Response(pdf.value as BodyInit, {
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': 'attachment; filename="catarinotlon-numeros.pdf"',
      'Cache-Control': 'private, no-store',
    },
  });
}
