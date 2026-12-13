/**
 * What to tell people when a request fails. The server's `code` is stable;
 * the words live here so they can be translated with the rest of the UI.
 */
import { ApiError } from './client';

export function errorMessage(err: unknown): string {
  if (!(err instanceof ApiError)) return 'Something went wrong. Try again.';
  switch (err.code) {
    case 'network':
      return 'No connection. Check your internet and try again.';
    case 'rate_limited': {
      const sec = (err.details as { retryAfterSec?: number } | undefined)?.retryAfterSec ?? 60;
      return sec >= 120 ? 'Too many tries. Please wait an hour and try again.' : `Please wait ${sec} seconds and try again.`;
    }
    case 'otp_invalid': {
      const left = (err.details as { attemptsLeft?: number } | undefined)?.attemptsLeft;
      return left ? `That code is wrong. ${left} ${left === 1 ? 'try' : 'tries'} left.` : 'That code is wrong.';
    }
    case 'otp_expired':
      return 'This code has expired. Send a new one.';
    case 'otp_locked':
      return 'Too many wrong codes. Send a new one.';
    case 'otp_send_failed':
      return 'We couldn’t send the code. Try again in a minute.';
    case 'provider_token_invalid':
      return 'Google sign-in didn’t work. Try again.';
    case 'provider_unavailable':
      return 'Google sign-in is unavailable right now. Try again shortly.';
    case 'provider_disabled':
      return 'Google sign-in isn’t available yet. Use your phone number.';
    case 'email_in_use':
      return 'An account with this Google email already exists. Contact support.';
    case 'account_suspended':
      return 'This account is suspended. Contact support.';
    case 'invalid_request':
      return 'Some details aren’t valid. Check them and try again.';
    default:
      return 'Something went wrong. Try again.';
  }
}
