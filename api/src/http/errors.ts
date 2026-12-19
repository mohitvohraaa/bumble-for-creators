/**
 * One error shape for the whole API, so the app handles errors in one place:
 *
 *   { "error": { "code": "otp_invalid", "message": "…", "requestId": "…" } }
 *
 * `code` is stable and machine-readable (the app switches on it).
 * `message` is for developers and logs, not shown to users: the app owns
 * user-facing text, so it can be translated.
 */
import type { ContentfulStatusCode } from 'hono/utils/http-status';

export class ApiError extends Error {
  constructor(
    readonly status: ContentfulStatusCode,
    readonly code: string,
    message: string,
    readonly details?: unknown,
  ) {
    super(message);
  }
}

export const notFound = (what = 'Resource') => new ApiError(404, 'not_found', `${what} not found`);
export const unauthorized = (message = 'Sign in required') => new ApiError(401, 'unauthorized', message);
export const tooManyRequests = (retryAfterSec: number) =>
  new ApiError(429, 'rate_limited', 'Too many requests', { retryAfterSec });
