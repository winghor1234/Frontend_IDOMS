/** The org-scoped statuses an admin can assign (PENDING is derived, never set). */
export type SettableUserStatus = 'ACTIVE' | 'INACTIVE' | 'SUSPENDED'
/** The full derived status a member can display as. */
export type MemberStatus = SettableUserStatus | 'PENDING'

export interface PlatformUser {
  id: string
  /** Null for a username-only account — staff without an email. */
  email: string | null
  /** The sign-in ID for people without an email; null for an email-only account. */
  username: string | null
  name: string | null
  phone: string | null
  avatar_url: string | null
  status: 'ACTIVE' | 'INACTIVE' | string
  email_verified_at: string | null
  last_login_at: string | null
  mfa_enabled: boolean
  /** An admin set their password and they have not replaced it with their own yet. */
  must_change_password: boolean
  created_at: string
}

export interface RoleSummary {
  id: string
  name: string
  is_system: boolean
}

export interface PlatformMember {
  id: string
  /** Null for a username-only account — render through `userLabel()`, never `name ?? email`. */
  email: string | null
  username: string | null
  name: string | null
  phone: string | null
  avatar_url: string | null
  status: string
  last_login_at: string | null
  mfa_enabled: boolean
  /** An admin set their password and they have not replaced it with their own yet. */
  must_change_password: boolean
  /**
   * Whether YOU — the caller — may change this person's username, email, password or 2FA: the
   * backend's managed-account rule. False for yourself, the owner, platform staff, anyone who
   * also belongs to another organization and, unless you are the owner, anyone who manages
   * users. Password actions additionally need the invite accepted (`accepted_at`).
   */
  can_manage_credentials: boolean
  member_id: string
  role: RoleSummary
  is_owner: boolean
  /**
   * The MEMBERSHIP row's timestamps, not the User account's. `invited_at` below is fixed at the
   * moment the invite went out; these two move when the membership is edited, which is what
   * Export Data's date range tests against.
   */
  created_at: string
  updated_at: string
  invited_at: string
  invited_by_id: string | null
  invitation_expires_at: string | null
  accepted_at: string | null
  role_expires_at: string | null
  last_active_at: string | null
  staff_id: string | null
  staff_title: string | null
  staff_note: string | null
  barcode: string | null
  /** Whether a badge (QR scan token) has ever been generated — see `api/badge.ts`. */
  has_badge: boolean
}

export interface MemberProfileInput {
  staff_id: string | null
  staff_title: string | null
  staff_note: string | null
  barcode?: string | null
}

export interface ListMembersParams {
  search?: string
  status?: MemberStatus
  role_id?: string
  limit?: number
  offset?: number
}

/** Raw pagination envelope returned by GET /users (bare, no outer wrapper). */
export interface PlatformMembersPage {
  items: PlatformMember[]
  total: number
  limit: number
  offset: number
}

/** GET /users/stats — powers the KPI cards + tab badges. */
export interface UserStats {
  total: number
  active: number
  inactive: number
  suspended: number
  pending: number
  mfa_enabled: number
}

/**
 * POST /users/:id/send-password-reset.
 *
 * `reset_url` is null when the account is not yours to manage (the owner, someone who also
 * belongs to another organization, …): handing an admin a working link to set that person's
 * password would be a takeover, so it went to their own inbox only.
 */
export interface PasswordResetIssuedResponse {
  reset_url: string | null
  expires_in: number
  /** Queued to the person's own inbox — false for an account with no email. */
  emailed: boolean
}

/** How a new member gets in: a setup link they redeem, or a password the admin sets now. */
export type SignInCredential = 'invite' | 'password'

/**
 * POST /users/invite. At least one of `email` / `username`, and a blank one travels as `null`,
 * never `''` — the API validates an empty string as an address. A body with only an email and
 * no `credential` is the plain emailed invite it always was.
 */
export interface InviteUserInput {
  email: string | null
  username: string | null
  name?: string
  role_id: string
  staff_id?: string | null
  staff_title?: string | null
  staff_note?: string | null
  credential: SignInCredential
  /** `credential: 'password'` only — the tenant policy (8–128, a letter and a digit). */
  password?: string
  /** `credential: 'password'` only; the server defaults it to true. */
  must_change_password?: boolean
  /** `credential: 'invite'` only, and moot without an email. The server defaults it to true. */
  send_email?: boolean
}

/**
 * PATCH /users/:id. `username` / `email` are sign-in details: send them only when they changed
 * (see `identityChanges`) — the server 403s a change the managed-account rule forbids.
 */
export interface UpdateUserInput {
  name?: string
  phone?: string | null
  avatar_url?: string | null
  username?: string | null
  email?: string | null
}

/** POST /users/:id/set-password. `must_change_password` defaults to true server-side. */
export interface SetPasswordInput {
  password: string
  must_change_password?: boolean
}

/**
 * GET /users/username-available. A malformed or reserved name is an ANSWER here, not a 422,
 * so the field can say why while the admin is still typing.
 */
export interface UsernameAvailability {
  /** The canonical form that would be stored. */
  username: string
  available: boolean
  reason: 'taken' | 'invalid' | 'reserved' | null
  /** A free alternative close to what was typed, when there is one. */
  suggestion: string | null
}

/**
 * POST /users/invite and /users/resend-invite.
 *
 * `invite_url` is built server-side from WEB_BASE_URL — never recompose it from
 * `window.location.origin`, or the copied link and the emailed one diverge whenever the
 * portal is served from a different host. `invite_emailed` means strictly "a mail was
 * queued": it is also false when the caller passed `send_email: false` and for a person
 * with no email address.
 *
 * `credential: 'password'` — the admin set a password, the member is active at once and the
 * three invite fields are null. The password itself is never echoed back.
 */
export interface InviteIssuedResponse {
  user: PlatformUser
  member_id: string
  credential: SignInCredential
  invite_token: string | null
  invite_url: string | null
  invitation_expires_at: string | null
  invite_emailed: boolean
}
