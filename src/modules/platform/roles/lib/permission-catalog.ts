import { Boxes, History, type LucideIcon, Shield } from 'lucide-react'

/**
 * Language-neutral permission catalog.
 *
 * The backend hands us raw codes like `platform.users.invite`
 * plus a `module`. This module turns a code into a `{ module, resourceKey, action,
 * tags }` shape so the UI can render a human feature label + a colored action chip,
 * with all display strings resolved from i18n (see `permission-labels.ts`). No
 * display strings live here — only structure, order, icons, and tone.
 */

export type ModuleKey = 'platform' | 'system' | 'modules'

export type ActionTone = 'neutral' | 'info' | 'warn' | 'danger'

export type PermissionTag = 'approval' | 'legacy' | 'danger'

export interface ParsedPermission {
  module: string
  /** i18n key into `roles.permissions.resources.*` (Title-Cased as fallback). */
  resourceKey: string
  /** i18n key into `roles.permissions.actions.*` (Title-Cased as fallback). */
  action: string
  tags: PermissionTag[]
}

/** Module display order + icon. Labels/descriptions come from i18n. */
export const MODULES: ReadonlyArray<{
  key: ModuleKey
  order: number
  icon: LucideIcon
}> = [
  { key: 'platform', order: 0, icon: Shield },
  // Org-wide change history. Sits next to Platform rather than with the modules
  // because `system.activity.*` is org-level, not a module entitlement — see
  // the note on the codes in the backend catalog.
  { key: 'system', order: 1, icon: History },
  { key: 'modules', order: 2, icon: Boxes },
]

const MODULE_ORDER = new Map<string, number>(
  MODULES.map((m) => [m.key, m.order])
)
const MODULE_ICON = new Map<string, LucideIcon>(
  MODULES.map((m) => [m.key, m.icon])
)

export function moduleOrder(key: string): number {
  return MODULE_ORDER.get(key) ?? 99
}

export function moduleIconFor(key: string): LucideIcon {
  return MODULE_ICON.get(key) ?? Shield
}

/**
 * Owner-only permissions the backend refuses to grant to any non-Owner role
 * (see `role.service.ts` danger-zone guard). Excluded from the builder so the
 * "Full access" preset equals what Admin/Manager actually hold.
 */
export const DANGER_ZONE_CODES = [
  'platform.organization.delete',
  'platform.members.transfer_ownership',
]

/** Tone per action — drives the colored chip (mapped to Badge variants in UI). */
export const ACTION_TONE: Record<string, ActionTone> = {
  read: 'neutral',
  test: 'neutral',
  manage: 'info',
  create: 'info',
  edit: 'info',
  invite: 'info',
  upload: 'info',
  approve: 'warn',
  transfer: 'warn',
  export: 'warn',
  enforce: 'warn',
  reset: 'warn',
  replay: 'warn',
  restore: 'warn',
  revoke: 'danger',
  delete: 'danger',
  remove: 'danger',
  permanentDelete: 'danger',
}

/**
 * Trailing segments treated as actions by the general parser. Anything not in
 * here is folded into the resourceKey (so `platform.users.barcode` → resource
 * `users.barcode`, action `manage`). Irregular codes are handled by
 * `CODE_OVERRIDES` / the recovery rule before this set is consulted.
 */
const ACTION_VERBS = new Set<string>([
  'read',
  'create',
  'edit',
  'update',
  'delete',
  'remove',
  'manage',
  'invite',
  'approve',
  'restore',
  'export',
  'upload',
  'test',
  'replay',
  'reset',
  'enforce',
  'view',
])

/** Map trailing segment → canonical action key when they differ. */
const ACTION_ALIASES: Record<string, string> = {
  update: 'edit',
  view: 'read',
}

/**
 * Irregular codes whose natural parse would mislabel them (verb-only module
 * codes, compound `verb_noun` codes, and noun codes that are really read-only).
 * Maps the full code to its `{ resourceKey, action }`.
 */
const CODE_OVERRIDES: Record<string, { resourceKey: string; action: string }> =
  {
    // platform
    'platform.organizations.manage': {
      resourceKey: 'organization',
      action: 'manage',
    },
    'platform.sessions.read_all': { resourceKey: 'sessions', action: 'read' },
    'platform.sessions.revoke_others': {
      resourceKey: 'sessions',
      action: 'revoke',
    },
    'platform.members.transfer_ownership': {
      resourceKey: 'ownership',
      action: 'transfer',
    },
    // system — the org-wide change history. `.restore` here undoes a *recorded change*
    // (re-applied through the owning service), which has nothing to do with the
    // soft-delete trash; without this override RECOVERY_SUFFIX would claim the
    // trailing `restore` and file it under "Trash & recovery".
    'system.activity.restore': { resourceKey: 'activity', action: 'restore' },
    // modules
    'modules.audit': { resourceKey: 'audit', action: 'read' },
  }

/** Soft-delete recovery codes share one `trash` resource across modules. */
const RECOVERY_SUFFIX: Record<string, { resourceKey: string; action: string }> =
  {
    trash_view: { resourceKey: 'trash', action: 'read' },
    restore: { resourceKey: 'trash', action: 'restore' },
    permanent_delete: { resourceKey: 'trash', action: 'permanentDelete' },
  }

function deriveTags(code: string, description: string | null): PermissionTag[] {
  const tags: PermissionTag[] = []
  const desc = (description ?? '').toLowerCase()
  if (code.endsWith('.approve')) tags.push('approval')
  if (desc.includes('legacy') || desc.includes('unused')) tags.push('legacy')
  if (code.endsWith('.permanent_delete') || code.endsWith('.override'))
    tags.push('danger')
  return tags
}

/** Parse a permission code into its language-neutral structure. */
export function parsePermission(
  code: string,
  description?: string | null
): ParsedPermission {
  const parts = code.split('.')
  const module = parts[0] ?? 'platform'
  const rest = parts.slice(1)
  const tags = deriveTags(code, description ?? null)

  const override = CODE_OVERRIDES[code]
  if (override) return { module, ...override, tags }

  const last = rest.at(-1)
  if (last && RECOVERY_SUFFIX[last]) {
    return { module, ...RECOVERY_SUFFIX[last], tags }
  }

  if (rest.length === 0) {
    return { module, resourceKey: 'admin', action: 'manage', tags }
  }

  if (last && ACTION_VERBS.has(last) && rest.length >= 1) {
    const action = ACTION_ALIASES[last] ?? last
    const resourceKey =
      rest.length === 1 ? 'admin' : rest.slice(0, -1).join('.')
    return { module, resourceKey, action, tags }
  }

  // No trailing verb → the whole remainder is the resource, action implied.
  return { module, resourceKey: rest.join('.'), action: 'manage', tags }
}

export function actionTone(action: string): ActionTone {
  return ACTION_TONE[action] ?? 'info'
}
