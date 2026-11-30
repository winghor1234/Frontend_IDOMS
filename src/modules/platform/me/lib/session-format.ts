import type { Session, SessionStatus } from '@/modules/platform/me/api/types'

/**
 * Presentation for the sessions surface. The API already does the PARSING (browser,
 * OS, network class, geo) — everything here is only about how those facts are spelled
 * and iconified, so the same session reads identically in the list, the hero panel and
 * the details dialog.
 *
 * Device and network iconography is shared with Activity via
 * `@/shared/lib/device-format`; what stays here is session-specific. The labels below
 * are plain English on purpose — `/platform/me` is an internal English-only surface,
 * whereas the shared module deals in i18n keys for the five-language screens.
 */

export { deviceIcon } from '@/shared/lib/device-format'

/** How the session was authenticated — "Signed in with…". */
const LOGIN_METHODS: Record<string, string> = {
  PASSWORD: 'Password',
  MFA_TOTP: 'Password + 2FA code',
  RECOVERY_CODE: 'Password + recovery code',
  INVITE: 'Invitation link',
  REGISTER: 'Sign-up',
  PLATFORM: 'Platform console',
}

export function loginMethodLabel(method: string | null): string | null {
  if (!method) return null
  return LOGIN_METHODS[method] ?? method
}

/** Why an ended session ended — only ever shown in the history view. */
const REVOKE_REASONS: Record<string, string> = {
  USER: 'Signed out from this page',
  USER_OTHERS: 'Caught by "sign out others"',
  PASSWORD_CHANGE: 'Password was changed',
  EMAIL_CHANGE: 'Email address was changed',
  LOGOUT: 'Signed out',
  LOGOUT_ALL: 'Signed out everywhere',
  ADMIN: 'Ended by an administrator',
  EXPIRED: 'Session expired',
}

export function revokeReasonLabel(reason: string | null): string | null {
  if (!reason) return null
  return REVOKE_REASONS[reason] ?? reason
}

export const STATUS_META: Record<
  SessionStatus,
  { label: string; variant: 'success' | 'muted' | 'outline' }
> = {
  ACTIVE: { label: 'Active', variant: 'success' },
  REVOKED: { label: 'Signed out', variant: 'muted' },
  EXPIRED: { label: 'Expired', variant: 'outline' },
}

/** A one-line "where from": location when the edge knew it, else the network class. */
export function placeLabel(session: Session): string {
  return session.network.location ?? session.network.label
}

/**
 * The raw `client_info` blob, flattened into ordered label/value rows for the details
 * grid. Unknown keys are passed through (title-cased) rather than dropped — the SPA may
 * start reporting something new before this file learns about it, and silently hiding
 * it would make the details view quietly lie about being complete.
 */
const CLIENT_INFO_LABELS: Record<string, string> = {
  platform: 'Platform',
  platform_version: 'Platform version',
  model: 'Model',
  arch: 'Architecture',
  browser_version: 'Browser build',
  cores: 'CPU cores',
  memory_gb: 'Memory',
  touch: 'Touch screen',
  display_mode: 'Display mode',
  color_scheme: 'Appearance',
  network: 'Connection',
  viewport: 'Window size',
  languages: 'Languages',
  timezone_offset: 'UTC offset',
  version: 'App version',
  locale: 'Locale',
  screen: 'Screen',
}

/** Keys already shown as first-class fields elsewhere in the dialog. */
const CLIENT_INFO_SKIP = new Set(['version', 'locale', 'timezone', 'screen'])

function titleCase(key: string): string {
  return key.replace(/_/g, ' ').replace(/^./, (c) => c.toUpperCase())
}

function displayValue(key: string, value: unknown): string {
  if (typeof value === 'boolean') return value ? 'Yes' : 'No'
  if (Array.isArray(value)) return value.join(', ')
  if (key === 'memory_gb' && typeof value === 'number') return `${value} GB`
  if (key === 'timezone_offset' && typeof value === 'number') {
    // JS reports minutes WEST of UTC; humans write UTC+7 for Vientiane.
    const minutes = -value
    const sign = minutes < 0 ? '-' : '+'
    const abs = Math.abs(minutes)
    const mm = abs % 60
    return `UTC${sign}${Math.floor(abs / 60)}${mm ? `:${String(mm).padStart(2, '0')}` : ''}`
  }
  return String(value)
}

export function clientInfoRows(
  info: Record<string, unknown> | null
): Array<{ label: string; value: string }> {
  if (!info) return []
  const order = Object.keys(CLIENT_INFO_LABELS)
  return Object.entries(info)
    .filter(
      ([key, value]) =>
        !CLIENT_INFO_SKIP.has(key) && value != null && value !== ''
    )
    .sort(([a], [b]) => {
      const ia = order.indexOf(a)
      const ib = order.indexOf(b)
      return (ia < 0 ? order.length : ia) - (ib < 0 ? order.length : ib)
    })
    .map(([key, value]) => ({
      label: CLIENT_INFO_LABELS[key] ?? titleCase(key),
      value: displayValue(key, value),
    }))
}
