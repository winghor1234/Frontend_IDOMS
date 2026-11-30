import type { TFunction } from 'i18next'

import { parseApiError } from '@/core/api/api-error'

/**
 * The two sign-in-detail refusals the backend explains with `meta` (both are on its
 * `DETAIL_BEARING` allowlist), read by `code` — never by message text, which is English prose
 * that will be reworded. Each gets a message in the viewer's language here.
 *
 *  - 409 `identity_conflict`: WHICH field clashed (`username` | `email`) and why:
 *      `taken` — another account holds it (a taken username may carry a free `suggestion`);
 *      `account_exists` — the email already has a NAFRI account, so it can only be INVITED;
 *      `username_mismatch` — that existing account has a different username.
 *  - 403 `credentials_not_managed`: the caller may manage users, but not THIS person's sign-in
 *    details (the managed-account rule) — `reason` says why.
 */
export interface IdentityConflict {
  field: 'email' | 'username'
  reason: 'taken' | 'account_exists' | 'username_mismatch'
  suggestion: string | null
}

const CONFLICT_REASONS = [
  'taken',
  'account_exists',
  'username_mismatch',
] as const

export function identityConflictOf(error: unknown): IdentityConflict | null {
  const api = parseApiError(error)
  if (api.code !== 'identity_conflict') return null
  return {
    field: api.meta?.field === 'email' ? 'email' : 'username',
    reason: CONFLICT_REASONS.find((r) => r === api.meta?.reason) ?? 'taken',
    suggestion: api.meta?.suggestion ?? null,
  }
}

export type CredentialsRefusal =
  | 'self'
  | 'owner'
  | 'platform_staff'
  | 'other_org'
  | 'peer_admin'
  | 'unknown'

const REFUSALS = [
  'self',
  'owner',
  'platform_staff',
  'other_org',
  'peer_admin',
] as const

export function credentialsRefusalOf(
  error: unknown
): CredentialsRefusal | null {
  const api = parseApiError(error)
  if (api.code !== 'credentials_not_managed') return null
  return REFUSALS.find((r) => r === api.meta?.reason) ?? 'unknown'
}

export function identityConflictMessage(
  t: TFunction,
  conflict: IdentityConflict
): string {
  switch (conflict.reason) {
    case 'account_exists':
      return t('users.signIn.errors.accountExists')
    case 'username_mismatch':
      return t('users.signIn.errors.usernameMismatch')
    default:
      return conflict.field === 'email'
        ? t('users.signIn.errors.emailTaken')
        : t('users.signIn.errors.usernameTaken')
  }
}

export function credentialsRefusalMessage(
  t: TFunction,
  reason: CredentialsRefusal
): string {
  switch (reason) {
    case 'self':
      return t('users.signIn.refusal.self')
    case 'owner':
      return t('users.signIn.refusal.owner')
    case 'platform_staff':
      return t('users.signIn.refusal.platformStaff')
    case 'other_org':
      return t('users.signIn.refusal.otherOrg')
    case 'peer_admin':
      return t('users.signIn.refusal.peerAdmin')
    default:
      return t('users.signIn.refusal.generic')
  }
}

type SignInField = 'username' | 'email' | 'password'
const SIGN_IN_FIELDS: readonly SignInField[] = ['username', 'email', 'password']

/**
 * A 422's issues on the sign-in fields — `loc` is `['body', field]` — for the rare value the
 * client mirror lets through (a reserved username typed faster than the live check answered).
 * The message is the server's, as `applyServerFieldErrors` does for every other form.
 */
export function signInValidationIssues(
  error: unknown
): Array<{ field: SignInField; message: string }> {
  const api = parseApiError(error)
  if (!api.isValidationError) return []
  return (api.issues ?? []).flatMap((issue) => {
    const field = SIGN_IN_FIELDS.find((f) => f === issue.loc.at(-1))
    return field ? [{ field, message: issue.msg }] : []
  })
}

/**
 * A failed set-password, said in the viewer's language where the reason is known: a refusal
 * names why, a pending invitee (a plain 400) is pointed at the invite. Anything else keeps the
 * server's message.
 */
export function setPasswordErrorMessage(t: TFunction, error: unknown): string {
  const refusal = credentialsRefusalOf(error)
  if (refusal) return credentialsRefusalMessage(t, refusal)
  const api = parseApiError(error)
  if (api.status === 400) return t('users.signIn.errors.pending')
  return api.errorDetail || t('users.signIn.setPassword.failed')
}
