import { describe, expect, it, vi } from 'vitest'

import { ApiError } from '@/core/api/api-error'
import {
  applyNewPasswordRejection,
  loginErrorMessage,
  mfaErrorMessage,
  newPasswordRejection,
  passwordChangeErrorMessage,
} from '@/modules/platform/auth/lib/login-error'

/** Identity translator — asserts on the KEY chosen, not on the translated copy. */
const t = (key: string) => key

/** What the backend actually returns; see tests/auth-login-contract.test.ts. */
const unauthorized = new ApiError(
  'Invalid username/email or password',
  401,
  'Invalid username/email or password',
  'unauthorized'
)

describe('loginErrorMessage', () => {
  it('maps a 401 to the generic credentials key, NOT the backend string', () => {
    expect(loginErrorMessage(unauthorized, t)).toBe('login.invalidCredentials')
  })

  it('maps a 429 to the rate-limit key', () => {
    const err = new ApiError(
      'Too many requests',
      429,
      undefined,
      'too_many_requests'
    )
    expect(loginErrorMessage(err, t)).toBe('login.tooManyAttempts')
  })

  it('maps a thrown non-HTTP failure (status 0) to the network key', () => {
    expect(loginErrorMessage(new TypeError('Failed to fetch'), t)).toBe(
      'login.networkError'
    )
  })

  it('passes a 403 detail through verbatim — inactive is not a wrong password', () => {
    const err = new ApiError(
      'User is inactive',
      403,
      'User is inactive',
      'forbidden'
    )
    expect(loginErrorMessage(err, t)).toBe('User is inactive')
  })

  it('falls back to the generic key for a 403 with no detail', () => {
    expect(loginErrorMessage(new ApiError('', 403), t)).toBe(
      'login.signInFailed'
    )
  })

  it('falls back to the generic key for a 500', () => {
    expect(
      loginErrorMessage(new ApiError('Internal server error', 500), t)
    ).toBe('login.signInFailed')
  })
})

describe('mfaErrorMessage', () => {
  it('maps a 401 to the invalid-CODE key — the password already passed', () => {
    expect(mfaErrorMessage(unauthorized, t)).toBe('login.mfa.invalidCode')
  })

  it('shares every non-401 mapping with loginErrorMessage', () => {
    const err = new ApiError('Too many requests', 429)
    expect(mfaErrorMessage(err, t)).toBe('login.tooManyAttempts')
  })
})

describe('passwordChangeErrorMessage — the first-sign-in gate', () => {
  it('maps a 401 to the wrong-CURRENT-password key — the session itself is fine', () => {
    const err = new ApiError(
      'Current password is incorrect',
      401,
      'Current password is incorrect',
      'unauthorized'
    )
    expect(passwordChangeErrorMessage(err, t)).toBe(
      'passwordGate.errors.currentIncorrect'
    )
  })

  it('shares the rate-limit and network keys with sign-in', () => {
    expect(passwordChangeErrorMessage(new ApiError('Too many', 429), t)).toBe(
      'login.tooManyAttempts'
    )
    expect(
      passwordChangeErrorMessage(new TypeError('Failed to fetch'), t)
    ).toBe('login.networkError')
  })

  it('never falls back to a "couldn\'t sign you in" line', () => {
    expect(passwordChangeErrorMessage(new ApiError('Boom', 500), t)).toBe(
      'passwordGate.errors.failed'
    )
  })
})

describe('newPasswordRejection — /me/change-password refusing the NEW password', () => {
  const reason = 'Password must include at least one letter and one digit'

  it("returns the server's own reason from a 422, as postSensitive throws it", () => {
    const err = new ApiError(reason, 422, reason, 'validation_error')
    expect(newPasswordRejection(err)).toBe(reason)
  })

  it('is null when the 422 carries no reason', () => {
    expect(newPasswordRejection(new ApiError('x', 422, ' '))).toBeNull()
  })

  it('is null for every other failure, which keeps its own message', () => {
    expect(
      newPasswordRejection(
        new ApiError('Wrong', 401, 'Current password is incorrect')
      )
    ).toBeNull()
    expect(newPasswordRejection(new ApiError('Too many', 429))).toBeNull()
    expect(newPasswordRejection(new TypeError('Failed to fetch'))).toBeNull()
  })
})

describe('applyNewPasswordRejection — the refusal under the new-password field', () => {
  it('sets it on `password` as a server error, focuses the field and says so', () => {
    const reason = 'Password must include at least one letter and one digit'
    const setError = vi.fn()

    const applied = applyNewPasswordRejection(
      new ApiError(reason, 422, reason, 'validation_error'),
      setError
    )

    expect(applied).toBe(true)
    expect(setError).toHaveBeenCalledWith(
      'password',
      { type: 'server', message: reason },
      { shouldFocus: true }
    )
  })

  it('leaves the form alone for any other failure, so the caller reports it', () => {
    const setError = vi.fn()

    expect(
      applyNewPasswordRejection(
        new ApiError('Wrong', 401, 'Current password is incorrect'),
        setError
      )
    ).toBe(false)
    expect(setError).not.toHaveBeenCalled()
  })
})
