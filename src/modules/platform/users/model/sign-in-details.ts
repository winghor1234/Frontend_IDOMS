import type { TFunction } from 'i18next'

import { userLabel } from '@/shared/lib/user-label'

import type { InviteIssuedResponse, SignInCredential } from '../api/types'

/** What the create page's success panel shows, and what "Copy sign-in details" copies. */
export interface IssuedMember {
  name: string | null
  /** Name → username → email; the panel's headline. */
  label: string
  username: string | null
  email: string | null
  credential: SignInCredential
  inviteUrl: string | null
  expiresAt: string | null
  emailed: boolean
  /**
   * The password the admin typed or generated. The server never echoes it back, so this local
   * copy is the only one — shown once, gone when the panel is left.
   */
  password: string | null
  mustChangePassword: boolean
}

export function toIssuedMember(
  res: InviteIssuedResponse,
  typedPassword: string
): IssuedMember {
  const withPassword = res.credential === 'password'
  return {
    name: res.user.name?.trim() || null,
    label: userLabel(res.user),
    username: res.user.username,
    email: res.user.email,
    credential: res.credential,
    inviteUrl: res.invite_url,
    expiresAt: res.invitation_expires_at,
    emailed: res.invite_emailed,
    password: withPassword ? typedPassword : null,
    mustChangePassword: withPassword && res.user.must_change_password,
  }
}

/**
 * The portal's sign-in page. Derived from the server-built invite link when there is one —
 * the same WEB_BASE_URL the emailed link uses — and from this tab's own origin otherwise.
 */
export function signInUrlFor(inviteUrl: string | null, origin: string): string {
  try {
    return `${new URL(inviteUrl ?? origin).origin}/login`
  } catch {
    return `${origin}/login`
  }
}

/**
 * The text an admin pastes into a chat with the new member — one fact per line, so it survives
 * any messenger's formatting, in the admin's language. The username goes out only this way:
 * nothing is ever emailed about it.
 */
export function signInDetailsText(
  t: TFunction,
  issued: IssuedMember,
  signInUrl: string
): string {
  const lines: string[] = []
  if (issued.name) lines.push(issued.name)
  if (issued.username)
    lines.push(t('users.signIn.details.username', { value: issued.username }))
  if (issued.email)
    lines.push(t('users.signIn.details.email', { value: issued.email }))
  if (issued.password)
    lines.push(t('users.signIn.details.password', { value: issued.password }))
  if (issued.inviteUrl)
    lines.push(t('users.signIn.details.setupLink', { value: issued.inviteUrl }))
  lines.push(t('users.signIn.details.signInAt', { value: signInUrl }))
  if (issued.password && issued.mustChangePassword)
    lines.push(t('users.signIn.details.changeNote'))
  return lines.join('\n')
}
