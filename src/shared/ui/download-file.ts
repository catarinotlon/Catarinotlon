import type { DownloadOutcome } from './runner-selection-dialog';

/**
 * Posts a JSON request and saves the answer as a file in the browser.
 *
 * @param url - The route that generates the file.
 * @param body - The request, sent as JSON.
 * @param fileName - The name to save the file under.
 * @returns `ok` once the file was handed to the browser, `empty` when the
 * server says there is nothing to include (422), or `error` otherwise.
 */
export async function downloadFile(
  url: string,
  body: unknown,
  fileName: string,
): Promise<DownloadOutcome> {
  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    if (response.status === 422) return 'empty';
    if (!response.ok) return 'error';

    const href = URL.createObjectURL(await response.blob());
    const link = document.createElement('a');
    link.href = href;
    link.download = fileName;
    document.body.append(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(href), 1000);
    return 'ok';
  } catch {
    return 'error';
  }
}
