/**
 * The account owner as returned by GET /me `.user` and by every profile/avatar
 * write (PATCH /me/profile, POST/DELETE /me/avatar, PUT /me/username,
 * POST /me/email/remove). `avatar_url` is a resolved URL (or null). `bio` was added
 * with the "My account" feature.
 */
export interface MeUser {
  id: string
  /** Null for a username-only account — which can't use "Forgot password" until it adds one. */
  email: string | null
  /** Sign-in ID for people without an email; null when the account signs in by email only. */
  username: string | null
  /** An admin set the password; the app holds on "choose a new password" until it changes. */
  must_change_password: boolean
  name: string | null
  bio: string | null
  phone: string | null
  avatar_url: string | null
  status: string
  email_verified_at: string | null
  last_login_at: string | null
  mfa_enabled: boolean
  is_platform_staff: boolean
  platform_staff_role: string | null
}

/** @deprecated Prefer {@link MeUser}. Retained for existing imports. */
export type MeProfile = MeUser

/** POST /me/change-password → number of OTHER sessions killed by the rotation. */
export interface ChangePasswordResult {
  revoked_sessions: number
}

/** POST /me/email-change → 202. The live email does not move until verified. */
export interface EmailChangePending {
  status: 'pending'
}

/** POST /me/email-change/verify (PUBLIC) → the address now confirmed & live. */
export interface EmailChangeVerified {
  email: string
}

export interface MfaStatus {
  enabled: boolean
  verified_at: string | null
  last_used_at: string | null
  /** Unused one-time recovery codes left. 0 when 2FA is off. */
  recovery_codes_remaining: number
}

export interface MfaEnrollPayload {
  secret: string
  otpauth_uri: string
  recovery_codes: string[]
}

export interface ApiKey {
  id: string
  name: string
  key_prefix: string
  scopes: string[]
  last_used_at: string | null
  last_used_ip: string | null
  expires_at: string | null
  revoked_at: string | null
  created_at: string
}

export interface ApiKeyCreated {
  api_key: ApiKey
  secret: string
}

export type SessionDeviceType =
  | 'desktop'
  | 'mobile'
  | 'tablet'
  | 'tv'
  | 'bot'
  | 'unknown'

export type SessionStatus = 'ACTIVE' | 'REVOKED' | 'EXPIRED'

/** What the device is — parsed server-side from the UA + client hints at sign-in. */
export interface SessionDevice {
  /** "Chrome 141 on macOS 15" — already assembled by the API, render as-is. */
  label: string
  type: SessionDeviceType | null
  browser: string | null
  browser_version: string | null
  os: string | null
  os_version: string | null
  engine: string | null
  model: string | null
  fingerprint: string | null
  user_agent: string | null
}

/** Where it connected from, and whether it has moved since sign-in. */
export interface SessionNetwork {
  ip_address: string | null
  ip_version: string | null
  type: 'LOOPBACK' | 'PRIVATE' | 'PUBLIC' | null
  /** Plain-words network class, e.g. "Local network". */
  label: string
  country_code: string | null
  region: string | null
  city: string | null
  /** "Vientiane, LA", or null when the edge resolved no geo — never invented. */
  location: string | null
  last_ip_address: string | null
  ip_changed: boolean
}

/** Self-reported by the app that signed in (X-Client-App / X-Client-Info). */
export interface SessionClient {
  app: string | null
  app_label: string | null
  version: string | null
  locale: string | null
  timezone: string | null
  screen: string | null
  /** Raw system info: platform, cores, memory_gb, touch, display_mode… */
  info: Record<string, unknown> | null
}

/** GET /me/security/sessions → items[] */
export interface Session {
  id: string
  organization_id: string | null
  status: SessionStatus
  is_current: boolean
  is_suspicious: boolean
  login_method: string | null
  revoked_reason: string | null
  created_at: string
  last_active_at: string | null
  expires_at: string | null
  revoked_at: string | null
  device: SessionDevice
  network: SessionNetwork
  client: SessionClient
}

/** The list envelope — counts come back with the rows, so no second call. */
export interface SessionList {
  items: Session[]
  total: number
  active_count: number
  current_session_id: string | null
}
