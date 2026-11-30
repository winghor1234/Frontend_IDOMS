import type { PlatformMember } from '../api/types'

/**
 * Which sign-in-related actions a member's ⋮ menu offers — one pure function so the list row
 * and the profile page cannot drift, and so the rules are testable without rendering a menu.
 *
 * `can_manage_credentials` is the server's managed-account rule, already evaluated for the
 * viewer. Password actions also need the invite accepted: a pending invitee's setup link would
 * break if an admin set a password under it, so the server refuses both (re-send the invite
 * instead). Resetting 2FA falls under the same rule — the server 403s it otherwise.
 */
export interface SignInActions {
  copyEmail: boolean
  copyUsername: boolean
  /** Pending only: issues a fresh link without mailing it — works with or without an email. */
  copyInviteLink: boolean
  /** Pending only, and only with an address to send it to. */
  resendInvite: boolean
  /** `email`: emailed (and shown to copy); `link`: no email, so the link is the only route. */
  passwordReset: 'email' | 'link' | null
  setPassword: boolean
  resetMfa: boolean
}

export function signInActions(
  member: PlatformMember,
  isSelf: boolean
): SignInActions {
  const accepted = !!member.accepted_at
  const managed = member.can_manage_credentials && !isSelf
  const passwordActions = managed && accepted
  return {
    copyEmail: !!member.email,
    copyUsername: !!member.username,
    copyInviteLink: !accepted,
    resendInvite: !accepted && !!member.email,
    passwordReset: passwordActions ? (member.email ? 'email' : 'link') : null,
    setPassword: passwordActions,
    resetMfa: managed && member.mfa_enabled,
  }
}
