import { format, formatDistanceToNow, parseISO } from 'date-fns'
import { useCallback } from 'react'
import {
  DEFAULT_ME_PREFERENCES,
  getCachedMePreferences,
  type MePreferences,
  useMePreferencesQuery,
} from '@/modules/platform/me/api/preferences-queries'

/**
 * Accepts epoch MILLISECONDS as well as an ISO string or a Date.
 *
 * The number form is for callers that hold an epoch timestamp (a `Date.now()` reading, say)
 * rather than an ISO string.
 */
function toDate(date: string | number | Date): Date {
  if (typeof date === 'number') return new Date(date)
  return typeof date === 'string' ? parseISO(date) : date
}

/**
 * Re-express an instant as a Date whose LOCAL wall-clock equals the instant's
 * wall-clock in `timeZone`, so date-fns tokens render the zoned time. Avoids a
 * `date-fns-tz` dependency (not installed) by reconstructing from `Intl` parts.
 * An unknown zone falls back to local time rather than throwing.
 */
function shiftToZone(d: Date, timeZone: string): Date {
  try {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone,
      hour12: false,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    }).formatToParts(d)
    const get = (t: string) => Number(parts.find((p) => p.type === t)?.value)
    let hour = get('hour')
    if (hour === 24) hour = 0 // some engines emit "24" for midnight under hour12:false
    return new Date(
      get('year'),
      get('month') - 1,
      get('day'),
      hour,
      get('minute'),
      get('second')
    )
  } catch {
    return d
  }
}

function resolveForFormat(
  date: string | number | Date,
  prefs: Pick<MePreferences, 'timezone'> | undefined
): Date {
  const d = toDate(date)
  return prefs?.timezone ? shiftToZone(d, prefs.timezone) : d
}

/**
 * Format a date. When `fmt` is omitted the user's `date_format` preference wins
 * (falling back to the historical `MMM d, yyyy`), and `timezone` is honoured.
 * Passing an explicit `fmt` keeps the old behaviour for existing callers.
 */
export function formatDate(date: string | number | Date, fmt?: string): string {
  const prefs = getCachedMePreferences()
  const token = fmt ?? prefs?.date_format ?? DEFAULT_ME_PREFERENCES.date_format
  return format(resolveForFormat(date, prefs), token)
}

/**
 * Time only. Honours `time_format` and `timezone`, exactly as {@link formatDateTime} does —
 * it is that function's second half, split out for layouts that put the date and the time on
 * separate rows and need one without the other.
 */
export function formatTime(date: string | number | Date): string {
  const prefs = getCachedMePreferences()
  const token = prefs?.time_format ?? DEFAULT_ME_PREFERENCES.time_format
  return format(resolveForFormat(date, prefs), token)
}

export function formatRelative(date: string | number | Date): string {
  return formatDistanceToNow(toDate(date), { addSuffix: true })
}

/**
 * Date + time. Honours `date_format`, `time_format` and `timezone`. With no
 * preferences cached this yields `MMM d, yyyy HH:mm` — identical to before.
 */
export function formatDateTime(date: string | number | Date): string {
  const prefs = getCachedMePreferences()
  const dateToken = prefs?.date_format ?? DEFAULT_ME_PREFERENCES.date_format
  const timeToken = prefs?.time_format ?? DEFAULT_ME_PREFERENCES.time_format
  return format(resolveForFormat(date, prefs), `${dateToken} ${timeToken}`)
}

/**
 * Reactive counterpart to {@link formatDate} — re-renders when the user changes
 * their `date_format` / `timezone` preference. Prefer this inside components.
 */
export function useFormatDate(): (
  date: string | number | Date,
  fmt?: string
) => string {
  const { data: prefs } = useMePreferencesQuery()
  return useCallback(
    (date: string | number | Date, fmt?: string) => {
      const token =
        fmt ?? prefs?.date_format ?? DEFAULT_ME_PREFERENCES.date_format
      return format(resolveForFormat(date, prefs), token)
    },
    [prefs]
  )
}

export function useFormatDateTime(): (date: string | number | Date) => string {
  const { data: prefs } = useMePreferencesQuery()
  return useCallback(
    (date: string | number | Date) => {
      const dateToken = prefs?.date_format ?? DEFAULT_ME_PREFERENCES.date_format
      const timeToken = prefs?.time_format ?? DEFAULT_ME_PREFERENCES.time_format
      return format(resolveForFormat(date, prefs), `${dateToken} ${timeToken}`)
    },
    [prefs]
  )
}
