/**
 * Wire types for `/trash`. One kernel serves every soft-deletable resource, so these
 * shapes are resource-independent — the backend normalises each model down to a label, a
 * sublabel and the delete metadata before it reaches here.
 */

/**
 * Resource keys the backend registry accepts. Must stay in step with `TRASH_RESOURCE_KEYS`
 * (`nafri-backend/src/modules/trash/trash.registry.ts`) — append here when a resource is
 * registered there.
 */
export const TRASH_RESOURCES = ['currencies', 'branches', 'roles'] as const

export type TrashResource = (typeof TRASH_RESOURCES)[number]

/** One trashed record, already normalised by the backend. */
export interface TrashRow {
  id: string
  /** Primary line. Never blank — the backend falls back to `#<id>`. */
  label: string
  /** Secondary line: code, email, reference. Null when the resource has none. */
  sublabel: string | null
  deleted_at: string
  deleted_by: string | null
  /** Resolved name of whoever deleted it. Null for rows deleted before Trash shipped. */
  deleted_by_name: string | null
  /** `deleted_at + retention_days`, computed server-side. Advisory — nothing purges yet. */
  purge_after: string
}

export interface TrashSummaryItem {
  resource: TrashResource
  count: number
}

/**
 * Resources are omitted from `items` when their count is zero, and resources the caller may
 * not view never appear at all — so the rail can be rendered straight from this without
 * risking a tab that 403s on click.
 */
export interface TrashSummary {
  items: TrashSummaryItem[]
  total: number
  retention_days: number
}

/**
 * A restore blocked because a LIVE row already holds the unique value the trashed row wants
 * back. Reported inside a 200 rather than thrown: a bulk restore is routinely part-success.
 */
export interface TrashConflict {
  id: string
  label: string
  field: string
  value: string
  live_id: string
  live_label: string
}

export interface TrashRestoreResult {
  requested: number
  restored: number
  conflicts: TrashConflict[]
}

export interface TrashPurgeResult {
  requested: number
  purged: number
}

export interface TrashListParams {
  resource: TrashResource
  page?: number
  limit?: number
  search?: string
  branch_id?: string
  /** `asc` surfaces the rows closest to their purge date first. */
  order?: 'asc' | 'desc'
}
