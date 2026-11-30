import type { UseFormSetError } from 'react-hook-form'

import { parseApiError } from '@/core/api/api-error'
import { BiometricError } from '@/core/webauthn'

/** Minimal shape of i18next's `t` — keeps this helper testable without an i18n instance. */
type Translate = (key: string) => string

/**
 * Turns whatever the login request threw into one line the user can act on.
 *
 * The 401 case stays deliberately generic and localized: the backend returns the SAME
 * "Invalid username/email or password" for an unknown account and a wrong password so it
 * can't be used to enumerate accounts, and echoing its English string here would only make
 * that message untranslated, not more useful.
 *
 * 403 is the exception — "User is inactive" vs "Platform staff access required" are
 * indistinguishable client-side, so the backend `detail` is passed through verbatim
 * (English-only, acceptable for a rare account-state case).
 */
export function loginErrorMessage(error: unknown, t: Translate): string {
  return messageFor(error, t, 'login.invalidCredentials')
}

/**
 * Same mapping for the second (2FA) step, where a 401 means the CODE was wrong — not the
 * password, which was already accepted to get the challenge token.
 */
export function mfaErrorMessage(error: unknown, t: Translate): string {
  return messageFor(error, t, 'login.mfa.invalidCode')
}

/**
 * Same mapping for biometric sign-in, plus the ceremony outcomes that never reach the
 * server. Cancelling an OS prompt is a NORMAL thing to do — it gets its own calm line
 * rather than the generic failure, and callers render it in muted text, not destructive red.
 */
export function biometricErrorMessage(error: unknown, t: Translate): string {
  if (error instanceof BiometricError) {
    switch (error.kind) {
      case 'cancelled':
        return t('login.biometric.cancelled')
      case 'unsupported':
        return t('login.biometric.unsupported')
      default:
        return t('login.biometric.failed')
    }
  }
  // Anything else came from the server: 401 here means the ASSERTION failed, which the
  // user cannot fix by retyping anything, so it points at the password form instead.
  return messageFor(error, t, 'login.biometric.failed')
}

/**
 * The first-sign-in password change. A 401 there means the CURRENT password was wrong —
 * the session itself is fine — and nothing about it says "sign in", so the fallback is the
 * gate's own line rather than `login.signInFailed`.
 */
export function passwordChangeErrorMessage(
  error: unknown,
  t: Translate
): string {
  switch (parseApiError(error).status) {
    case 401:
      return t('passwordGate.errors.currentIncorrect')
    case 429:
      return t('login.tooManyAttempts')
    case 0:
      return t('login.networkError')
    default:
      return t('passwordGate.errors.failed')
  }
}

/**
 * Why the server refused the new password on `/me/change-password` — the first-sign-in gate and
 * My Account ▸ Security — or null when the call failed for another reason.
 *
 * On that route a 422 can only be about the new password: both forms make sure the current one
 * is filled in, and `revoke_other_sessions` is always a boolean. The text is the server's own,
 * shown verbatim as `applyServerFieldErrors` shows every 422; `passwordFormShape` already says,
 * in the viewer's language, everything the policy checks today.
 */
export function newPasswordRejection(error: unknown): string | null {
  const apiError = parseApiError(error)
  if (apiError.status !== 422) return null
  return apiError.detail?.trim() || null
}

/**
 * Puts that refusal under the form's `password` field and focuses it. Returns true when it
 * did, so the caller skips its own generic message — the contract of `applyServerFieldErrors`,
 * which cannot serve here: `postSensitive` keeps no per-field issues, and the server's
 * `new_password` is `password` in both forms.
 */
export function applyNewPasswordRejection(
  error: unknown,
  setError: UseFormSetError<{ password: string }>
): boolean {
  const rejection = newPasswordRejection(error)
  if (!rejection) return false
  setError(
    'password',
    { type: 'server', message: rejection },
    { shouldFocus: true }
  )
  return true
}

/** True when the user simply dismissed the prompt — not an error worth alarming them over. */
export function isBiometricCancellation(error: unknown): boolean {
  return error instanceof BiometricError && error.kind === 'cancelled'
}

function messageFor(
  error: unknown,
  t: Translate,
  unauthorizedKey: string
): string {
  const apiError = parseApiError(error)
  switch (apiError.status) {
    case 401:
      return t(unauthorizedKey)
    case 429:
      return t('login.tooManyAttempts')
    // `parseApiError` maps a thrown non-HTTP failure (offline, DNS, CORS) to status 0.
    case 0:
      return t('login.networkError')
    case 403:
      return apiError.errorDetail || t('login.signInFailed')
    default:
      return t('login.signInFailed')
  }
}
