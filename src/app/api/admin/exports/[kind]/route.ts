import { getTranslations } from 'next-intl/server';

import { exportRunners, getAdminUser } from '@/composition';
import { parseRunnerSelection, type ExportKind } from '@/modules/registration';

export const runtime = 'nodejs';

const BYTE_ORDER_MARK = '﻿';
const KINDS: readonly ExportKind[] = ['registrations', 'shirts'];

/**
 * Generates an export of the runners the admin chose. It is never stored or logged.
 *
 * @remarks
 * Anyone but an admin, and an unknown export, get "not found". A selection it
 * cannot read gets 400, and one with no active runner gets 422.
 */
export async function POST(
  request: Request,
  { params }: { params: Promise<{ kind: string }> },
): Promise<Response> {
  const admin = await getAdminUser();
  if (!admin.ok) return new Response(null, { status: 404 });

  const { kind } = await params;
  const known = KINDS.find((item) => item === kind);
  if (!known) return new Response(null, { status: 404 });

  const selection = parseRunnerSelection(await request.json().catch(() => null));
  if (!selection) return new Response(null, { status: 400 });

  const [t, state] = await Promise.all([
    getTranslations({ locale: 'es', namespace: 'admin.export' }),
    getTranslations({ locale: 'es', namespace: 'admin.list.state' }),
  ]);
  const csv = await exportRunners({
    kind: known,
    selection,
    labels: {
      registrations: {
        bibNumber: t('bib'),
        runnerName: t('runner'),
        distance: t('distance'),
        shirtSize: t('size'),
        shirtName: t('shirt'),
        status: t('status'),
      },
      shirts: { shirtSize: t('size'), shirtName: t('shirt'), runnerName: t('runner') },
      statuses: {
        confirmed: state('paid'),
        payment_in_review: state('in_review'),
        pending_payment: state('pending'),
      },
    },
  });
  if (!csv.ok) return new Response(null, { status: 422 });

  return new Response(`${BYTE_ORDER_MARK}${csv.value}`, {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="catarinotlon-${known}.csv"`,
      'Cache-Control': 'private, no-store',
    },
  });
}
