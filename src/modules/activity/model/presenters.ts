import type { TFunction } from 'i18next'

import type {
  ActivityAction,
  ActivityActor,
  ActivityItem,
  ActivitySeverity,
  FieldChange,
} from './types'

/**
 * How each action reads and looks.
 *
 * The labels are past-tense and plain — "Cancelled", not `VOID`. Nobody should have to learn
 * the database's vocabulary to read their own history.
 */
export const ACTION_TONE: Record<
  ActivityAction,
  'created' | 'edited' | 'removed' | 'permission' | 'auth' | 'neutral'
> = {
  CREATE: 'created',
  UPDATE: 'edited',
  RESTORE: 'created',
  DELETE: 'removed',
  ARCHIVE: 'removed',
  VOID: 'removed',
  CANCEL: 'removed',
  REFUND: 'removed',
  PERMISSION_GRANT: 'permission',
  PERMISSION_REVOKE: 'permission',
  LOGIN: 'auth',
  LOGOUT: 'auth',
  LOGIN_FAILED: 'auth',
  EXPORT: 'neutral',
  IMPORT: 'neutral',
  SETTING_CHANGE: 'edited',
}

const TONE_CLASS: Record<string, string> = {
  created:
    'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-transparent',
  edited: 'bg-sky-500/10 text-sky-600 dark:text-sky-400 border-transparent',
  removed: 'bg-red-500/10 text-red-600 dark:text-red-400 border-transparent',
  permission:
    'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-transparent',
  auth: 'bg-violet-500/10 text-violet-600 dark:text-violet-400 border-transparent',
  neutral: 'bg-muted text-muted-foreground border-transparent',
}

export function actionClass(action: ActivityAction): string {
  return TONE_CLASS[ACTION_TONE[action]] ?? TONE_CLASS.neutral!
}

export function actionLabel(t: TFunction, action: ActivityAction): string {
  return t(`modules.activity.action.${action}`, {
    defaultValue: action.replace(/_/g, ' ').toLowerCase(),
  })
}

/** Only WARNING and CRITICAL earn a marker — everything flagged is nothing flagged. */
export function isNoteworthy(severity: ActivitySeverity): boolean {
  return severity === 'WARNING' || severity === 'CRITICAL'
}

/** A record type rendered as words: `org_currency` → "Currency". */
export function entityLabel(t: TFunction, entityType: string): string {
  return t(`modules.activity.entity.${entityType}`, {
    defaultValue: entityType
      .replace(/_/g, ' ')
      .replace(/^\w/, (c) => c.toUpperCase()),
  })
}

/** A field name rendered as words: `rate_to_base` → "Exchange rate". */
export function fieldLabel(t: TFunction, field: string): string {
  return t(`modules.activity.field.${field}`, {
    defaultValue: field
      .replace(/_/g, ' ')
      .replace(/^\w/, (c) => c.toUpperCase()),
  })
}

/** Who did it, in one string. Falls back through name → email → "System". */
export function actorName(t: TFunction, actor: ActivityActor): string {
  if (actor.type === 'SYSTEM') return t('modules.activity.actor.system')
  if (actor.type === 'GUEST') return t('modules.activity.actor.guest')
  return (
    actor.name?.trim() ||
    actor.email?.trim() ||
    t('modules.activity.actor.unknown')
  )
}

/** Two initials for the avatar. Works on a Lao name and on an email alike. */
export function actorInitials(actor: ActivityActor): string {
  const source = actor.name?.trim() || actor.email?.trim() || '?'
  const words = source.split(/[\s@._-]+/).filter(Boolean)
  if (words.length === 0) return '?'
  if (words.length === 1) return words[0]!.slice(0, 2).toUpperCase()
  return (words[0]![0]! + words[1]![0]!).toUpperCase()
}

/**
 * Stable per-person avatar tint. Hashing the actor id (rather than cycling by row
 * index) keeps one person the same colour everywhere on the page, which is what makes
 * "that's Noy again" readable at a glance while scrolling.
 */
const AVATAR_TINTS = [
  'bg-orange-500/15 text-orange-600 dark:text-orange-300',
  'bg-sky-500/15 text-sky-600 dark:text-sky-300',
  'bg-emerald-500/15 text-emerald-600 dark:text-emerald-300',
  'bg-violet-500/15 text-violet-600 dark:text-violet-300',
  'bg-pink-500/15 text-pink-600 dark:text-pink-300',
]

export function actorTint(actor: ActivityActor): string {
  if (actor.type === 'SYSTEM') return 'bg-muted text-muted-foreground'
  const seed = actor.id ?? actor.email ?? actor.name ?? ''
  let hash = 0
  for (let i = 0; i < seed.length; i += 1)
    hash = (hash * 31 + seed.charCodeAt(i)) | 0
  return AVATAR_TINTS[Math.abs(hash) % AVATAR_TINTS.length]!
}

/**
 * The sentence for a row.
 *
 * Built from `summary_key` + `summary_params` when the backend supplied one, and from
 * action + record otherwise. Never assembled by concatenating translated fragments —
 * Lao word order differs from English, so "X changed Y" has to be one whole phrase in
 * each language, not three pieces glued together.
 */
export function summaryText(
  t: TFunction,
  item: ActivityItem,
  opts: { isYou: boolean }
): string {
  const who = opts.isYou
    ? t('modules.activity.actor.you')
    : actorName(t, item.actor)
  const record = item.entity.label ?? entityLabel(t, item.entity.type)

  if (item.summary_key) {
    const params = item.summary_params ?? {}
    const translated = t(item.summary_key, {
      ...params,
      // `items` is what the backend calls a line count; i18next only pluralises on `count`.
      count:
        typeof params.count === 'number'
          ? params.count
          : typeof params.items === 'number'
            ? params.items
            : undefined,
      who,
      record,
      defaultValue: '',
    })
    if (translated) return translated
  }

  return t(`modules.activity.sentence.${item.action}`, {
    who,
    record,
    type: entityLabel(t, item.entity.type).toLowerCase(),
    defaultValue: t('modules.activity.sentence.fallback', {
      who,
      record,
      action: actionLabel(t, item.action).toLowerCase(),
    }),
  })
}

/** A value as it should read in a diff chip. `null` becomes an em dash, not "null". */
export function formatChangeValue(t: TFunction, value: unknown): string {
  if (value === null || value === undefined || value === '') return '—'
  if (typeof value === 'boolean') {
    return value
      ? t('modules.activity.value.on')
      : t('modules.activity.value.off')
  }
  if (typeof value === 'number') return value.toLocaleString()
  if (typeof value === 'string') return value
  return JSON.stringify(value)
}

function asRecord(value: unknown): Record<string, unknown> | null {
  return value !== null &&
    typeof value === 'object' &&
    !Array.isArray(value) &&
    Object.keys(value).length > 0
    ? (value as Record<string, unknown>)
    : null
}

/**
 * A CREATE/DELETE snapshot, rendered in the same three columns as a diff.
 *
 * Those actions record `new_value` / `old_value` — a whole record — rather than a field
 * list, so a pane driven only by `changes` showed them with no "what changed" section at
 * all. The absent side stays empty: a creation genuinely has no previous value, and
 * inventing one would be worse than the blank.
 */
export function snapshotRows(before: unknown, after: unknown): FieldChange[] {
  const from = asRecord(before)
  const to = asRecord(after)
  if (!from && !to) return []
  const fields = [
    ...new Set([...Object.keys(from ?? {}), ...Object.keys(to ?? {})]),
  ]
  return fields.map((field) => ({
    field,
    from: from?.[field] ?? null,
    to: to?.[field] ?? null,
  }))
}

/**
 * Which single change to show inline on the row.
 *
 * One chip, never three: the row is a sentence, and the point of the chip is to answer
 * the question without a click. The rest are reachable via "N more changes".
 */
export function primaryChange(changes: FieldChange[]): FieldChange | null {
  if (changes.length === 0) return null
  // Prefer a field the reader is likely to have come looking for.
  const PRIORITY = ['rate_to_base', 'price', 'status', 'is_active', 'name']
  for (const field of PRIORITY) {
    const hit = changes.find((c) => c.field === field)
    if (hit) return hit
  }
  return changes[0]!
}
