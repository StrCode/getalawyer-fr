/**
 * The page an email confirmation link opens (/verify-email): what the API's
 * answer means, and where it may go next.
 */
export type VerifyEmailOutcome = 'confirmed' | 'expired' | 'invalid' | 'other_account' | 'unreachable'

/** Better Auth's verify-email answer, as its client returns it: no error is success. */
export function verifyEmailOutcome(error: { code?: string, status?: number } | null | undefined): VerifyEmailOutcome {
  if (!error) return 'confirmed'
  switch (error.code) {
    case 'TOKEN_EXPIRED': return 'expired'
    case 'INVALID_USER': return 'other_account'
    case 'INVALID_TOKEN':
    case 'USER_NOT_FOUND': return 'invalid'
    default: return error.status && error.status < 500 ? 'invalid' : 'unreachable'
  }
}

/** Only a path on this site ("/…", never "//…" or another address); the dashboard otherwise. */
export function safeNextPath(next: unknown): string {
  if (typeof next !== 'string' || !next.startsWith('/') || next.startsWith('//') || next.includes('\\')) return '/dashboard'
  return next
}
