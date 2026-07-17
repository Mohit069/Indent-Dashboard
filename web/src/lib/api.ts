import { ApiErrorSchema, DayResponseSchema, SUPPORTED_API_VERSION, type DayResponse } from './schemas';

/**
 * The only fetch() in the application.
 *
 * ---------------------------------------------------------------------------
 * DO NOT ADD HEADERS TO THIS REQUEST.
 *
 * Apps Script cannot set response headers, so a cross-origin GET only works as a
 * "simple request": no custom headers, and the browser must follow the 302 to
 * googleusercontent.com. Add an Authorization or Content-Type header and the
 * browser sends a preflight OPTIONS that Apps Script cannot answer — every request
 * then fails with an opaque CORS error that looks exactly like a server outage and
 * tells you nothing. Bare fetch(url). That is the design.
 *
 * This is also the single seam for future growth: search, extra filters, or an
 * export endpoint are added here as more query params, and nothing downstream
 * changes.
 * ---------------------------------------------------------------------------
 */

const BASE_URL = import.meta.env.VITE_API_BASE_URL as string | undefined;

export class ApiError extends Error {
  code: string;

  constructor(message: string, code: string) {
    super(message);
    this.name = 'ApiError';
    this.code = code;
  }
}

/** Every response for one date, read live from the sheet. */
export async function fetchDay(date: string): Promise<DayResponse> {
  if (!BASE_URL) {
    throw new ApiError(
      'VITE_API_BASE_URL is not set. Add it to web/.env and restart the dev server.',
      'NO_BASE_URL',
    );
  }

  const url = new URL(BASE_URL);
  url.searchParams.set('date', date);

  // Google's edge will happily serve a cached 200 for an identical URL. Since the
  // whole point is that an edit in the sheet shows up on the next refresh, each
  // request has to be unique — otherwise the browser can answer from its own cache
  // and the dashboard shows data the sheet no longer contains.
  url.searchParams.set('t', String(Date.now()));

  // Apps Script can hang. Without a timeout, a stalled request would leave the UI
  // spinning forever instead of surfacing an error.
  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), 25_000);

  let response: Response;
  try {
    response = await fetch(url.toString(), {
      method: 'GET',
      redirect: 'follow', // Apps Script 302s to googleusercontent.com. Required.
      cache: 'no-store',
      signal: controller.signal,
    });
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') {
      throw new ApiError('The request to Google Sheets timed out.', 'TIMEOUT');
    }
    throw new ApiError('Could not reach the Google Sheets service.', 'NETWORK');
  } finally {
    window.clearTimeout(timeout);
  }

  if (!response.ok) {
    throw new ApiError(`Google Sheets returned ${response.status}.`, `HTTP_${response.status}`);
  }

  // A broken Apps Script deployment often serves an HTML error page with a 200.
  // Parsing that as JSON throws a cryptic SyntaxError deep in the stack, so it gets
  // translated into something actionable.
  const text = await response.text();
  let payload: unknown;
  try {
    payload = JSON.parse(text);
  } catch {
    throw new ApiError(
      'Google Sheets returned something that was not JSON. The Apps Script deployment may need to be re-authorised.',
      'BAD_JSON',
    );
  }

  const failed = ApiErrorSchema.safeParse(payload);
  if (failed.success) {
    throw new ApiError(failed.data.error.message, failed.data.error.code);
  }

  const version = (payload as { apiVersion?: number } | null)?.apiVersion;
  if (typeof version === 'number' && version > SUPPORTED_API_VERSION) {
    throw new ApiError(
      'This app is out of date and cannot read the new data format. Please refresh the page.',
      'VERSION_MISMATCH',
    );
  }

  /*
   * The trust boundary. The payload is validated, never asserted — rendering a
   * half-understood shape would put wrong values on screen that nobody could tell
   * were wrong, which is worse than showing nothing at all.
   */
  const parsed = DayResponseSchema.safeParse(payload);
  if (parsed.success) return parsed.data;

  throw new ApiError(
    'The data arrived in an unexpected shape, so it has not been displayed.',
    'SCHEMA_MISMATCH',
  );
}

export const queryKeys = {
  day: (date: string) => ['day', date] as const,
};
