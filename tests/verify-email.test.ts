import { describe, expect, it } from 'vitest'
import { safeNextPath, verifyEmailOutcome } from '~/lib/verify-email'

describe('the email confirmation page', () => {
  it('reads the API answer', () => {
    expect(verifyEmailOutcome(null)).toBe('confirmed')
    expect(verifyEmailOutcome({ code: 'TOKEN_EXPIRED', status: 401 })).toBe('expired')
    expect(verifyEmailOutcome({ code: 'INVALID_USER', status: 401 })).toBe('other_account')
    expect(verifyEmailOutcome({ code: 'INVALID_TOKEN', status: 401 })).toBe('invalid')
    expect(verifyEmailOutcome({ code: 'USER_NOT_FOUND', status: 401 })).toBe('invalid')
    expect(verifyEmailOutcome({ status: 502 })).toBe('unreachable')
  })

  it('only goes on to a path on this site', () => {
    expect(safeNextPath('/dashboard?emailVerified=1')).toBe('/dashboard?emailVerified=1')
    for (const elsewhere of [undefined, '', 'https://evil.example', '//evil.example', '/\\evil.example', ['/dashboard']]) {
      expect(safeNextPath(elsewhere)).toBe('/dashboard')
    }
  })
})
