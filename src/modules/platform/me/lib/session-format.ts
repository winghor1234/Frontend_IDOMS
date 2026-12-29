import type { Session, SessionStatus } from '@/modules/platform/me/api/types'

/**
 * Presentation for the sessions surface. The API already does the PARSING (browser,
 * OS, network class, geo) — everything here is only about how those facts are spelled
 * and iconified, so the same session reads identically in the list, the hero panel and
 * the details dialog.
 *
 * Device and network iconography is shared with Activity via
 * `@/shared/lib/device-format`; what stays here is session-specific. Every label is an
 * i18n key under `modules.me.sessions`, resolved through the caller's translator `k`;
 * an unknown server value falls back to itself.
 */

export { deviceIcon } from '@/shared/lib/device-format'

/** `t` scoped to `modules.me.sessions`. */
export type SessionTr = (
  key: string,
  options?: Record<string, unknown>
) => string

/** How the session was authenticated — "Signed in with…". */
export function loginMethodLabel(
  method: string | null,
  k: SessionTr
): string | null {
  if (!method) return null
  return k(`method.${method}`, { defaultValue: method })
}

/** Why an ended session ended — only ever shown in the history view. */
export function revokeReasonLabel(
  reason: string | null,
  k: SessionTr
): string | null {
  if (!reason) return null
  return k(`reason.${reason}`, { defaultValue: reason })
}

/** Badge colour of each status; its word is `k(`status.${status}`)`. */
export const STATUS_VARIANT: Record<
  SessionStatus,
  'success' | 'muted' | 'outline'
> = {
  ACTIVE: 'success',
  REVOKED: 'muted',
  EXPIRED: 'outline',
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
/** Known keys in display order; each has a label at `info.<key>`. */
const CLIENT_INFO_ORDER = [
  'platform',
  'platform_version',
  'model',
  'arch',
  'browser_version',
  'cores',
  'memory_gb',
  'touch',
  'display_mode',
  'color_scheme',
  'network',
  'viewport',
  'languages',
  'timezone_offset',
  'version',
  'locale',
  'screen',
]

/** Keys already shown as first-class fields elsewhere in the dialog. */
const CLIENT_INFO_SKIP = new Set(['version', 'locale', 'timezone', 'screen'])

function titleCase(key: string): string {
  return key.replace(/_/g, ' ').replace(/^./, (c) => c.toUpperCase())
}

function displayValue(key: string, value: unknown, k: SessionTr): string {
  if (typeof value === 'boolean') return value ? k('info.yes') : k('info.no')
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
  info: Record<string, unknown> | null,
  k: SessionTr
): Array<{ label: string; value: string }> {
  if (!info) return []
  const order = CLIENT_INFO_ORDER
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
      label: k(`info.${key}`, { defaultValue: titleCase(key) }),
      value: displayValue(key, value, k),
    }))
}
