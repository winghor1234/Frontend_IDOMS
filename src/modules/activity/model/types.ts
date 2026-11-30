/**
 * System / Activity — the org-wide change history.
 *
 * The wire shape is already close to what the UI renders, deliberately: a row carries
 * its actor, its record and its diff so the list can show a full sentence without a
 * second request per row.
 */

export const ACTIVITY_ACTIONS = [
  'CREATE',
  'UPDATE',
  'DELETE',
  'RESTORE',
  'ARCHIVE',
  'LOGIN',
  'LOGOUT',
  'LOGIN_FAILED',
  'PERMISSION_GRANT',
  'PERMISSION_REVOKE',
  'VOID',
  'CANCEL',
  'REFUND',
  'EXPORT',
  'IMPORT',
  'SETTING_CHANGE',
] as const
export type ActivityAction = (typeof ACTIVITY_ACTIONS)[number]

export const ACTIVITY_SEVERITIES = [
  'INFO',
  'NOTICE',
  'WARNING',
  'CRITICAL',
] as const
export type ActivitySeverity = (typeof ACTIVITY_SEVERITIES)[number]

export type ActivityActorType =
  | 'USER'
  | 'STAFF'
  | 'SYSTEM'
  | 'API_KEY'
  | 'GUEST'

/** One changed field. `from`/`to` are already redacted and scalar-ish server-side. */
export type FieldChange = {
  field: string
  from: unknown
  to: unknown
}

export type ActivityActor = {
  id: string | null
  type: ActivityActorType
  name: string | null
  email: string | null
  role: string | null
  is_staff: boolean
}

export type ActivityEntity = {
  type: string
  id: string | null
  label: string | null
  /** Portal path for the record, or null when this type has no page of its own. */
  url: string | null
}

/**
 * What was at the keyboard. Derived server-side from the recorded user agent, so rows
 * written long before the device columns existed still arrive filled in — `label` is
 * null only when the row carries nothing to build one from (cron, seed, a client that
 * sent no UA), and that renders as absence, never as "Unknown".
 */
export type ActivityDevice = {
  label: string | null
  /** desktop | mobile | tablet | tv | bot | unknown */
  type: string | null
  browser: string | null
  browser_version: string | null
  os: string | null
  os_version: string | null
  engine: string | null
  model: string | null
  is_bot: boolean
  user_agent: string | null
}

export type ActivityNetwork = {
  ip_address: string | null
  ip_version: string | null
  /** LOOPBACK | PRIVATE | PUBLIC */
  type: string | null
  /** The server's English label. Five-language surfaces translate `type` instead. */
  label: string
  country_code: string | null
  region: string | null
  city: string | null
  /** "Vientiane, LA" when the edge resolved geo, else null — never invented. */
  location: string | null
}

/** Self-reported by the SPA via `X-Client-App` — helpful, not trusted. */
export type ActivityClient = {
  app: string | null
  app_label: string | null
  version: string | null
}

export type ActivityItem = {
  id: string
  action: ActivityAction
  severity: ActivitySeverity
  actor: ActivityActor
  entity: ActivityEntity
  branch: { id: string | null; name: string | null }
  summary_key: string | null
  summary_params: Record<string, unknown> | null
  changes: FieldChange[]
  is_reversible: boolean
  /** Enough for a row icon; the full device block is detail-only. */
  device_type: string | null
  /** Which sign-in this happened in; null for system/cron and for failed sign-ins. */
  session_id: string | null
  created_at: string
}

export type ActivityDetail = ActivityItem & {
  old_value: unknown
  new_value: unknown
  /** The engineering half. The IP and the user agent live in `network`/`device`. */
  request: {
    id: string | null
    method: string | null
    path: string | null
    status_code: number | null
    duration_ms: number | null
  }
  device: ActivityDevice
  network: ActivityNetwork
  client: ActivityClient
  /** Null for system/cron rows, API keys, failed sign-ins, and vanished sessions. */
  session: ActivitySession | null
  related_in_request: ActivityItem[]
}

export type ActivitySession = {
  id: string
  login_method: string | null
  started_at: string
  is_current: boolean
  /** How many recorded changes belong to this sign-in, including this one. */
  event_count: number
}

export type ActivityStats = {
  total: number
  today: number
  actors: number
  deletions: number
  needs_attention: number
}

export type ActivityFacet = {
  value: string
  count: number
  label?: string | null
}

export type ActivityFacets = {
  actions: ActivityFacet[]
  severities: ActivityFacet[]
  entity_types: ActivityFacet[]
  actors: ActivityFacet[]
  branches: ActivityFacet[]
}

export type ActivityPage = {
  items: ActivityItem[]
  next_cursor: string | null
  has_more: boolean
  total: number
}

/**
 * URL state. Multi-value filters travel as comma-separated strings all the way from
 * the address bar to the API — the backend's param-pollution guard collapses repeated
 * keys, so an array encoding would silently drop every value but one.
 */
export type ActivitySearchParams = {
  q?: string
  action?: string
  severity?: string
  entity_type?: string
  /** Scopes the feed to one record — the "history of this thing" view. */
  entity_id?: string
  actor_id?: string
  /** Scopes the feed to one sign-in — set by the detail pane's session CTA. */
  session_id?: string
  staff_only?: boolean
  branch_id?: string
  date_from?: string
  date_to?: string
  mine?: boolean
  /** Which row's detail pane is open. */
  selected?: string
}
