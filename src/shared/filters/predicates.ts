import { endOfDay, startOfDay } from 'date-fns'

import type { NumberRange } from './types'

/**
 * The matchers a `predicate` is composed from.
 *
 * Each one takes the FILTER first and the ROW VALUE second, and each returns `true` when the
 * filter is off. That shape is what lets a predicate read as a flat `&&` chain with no `if`
 * guards, and it is why "unset means ignored" cannot be forgotten in one entity and honoured in
 * the next.
 */

/** One of the selected values, or nothing selected. */
export function matchesMulti(
  selected: readonly string[],
  value: string | null | undefined
): boolean {
  if (selected.length === 0) return true
  return value != null && selected.includes(value)
}

/**
 * The row holds a LIST (tags, `branch_ids`) and matches if it overlaps the
 * selection at all — OR, not AND. "Show me things tagged drinks or imported" is the question
 * people actually ask of a tag filter.
 */
export function matchesMultiAny(
  selected: readonly string[],
  values: readonly string[] | null | undefined
): boolean {
  if (selected.length === 0) return true
  if (!values || values.length === 0) return false
  return values.some((v) => selected.includes(v))
}

export function matchesBool(
  want: boolean | undefined,
  actual: boolean | null | undefined
): boolean {
  if (want === undefined) return true
  return Boolean(actual) === want
}

/** Inclusive on both ends. A row with no value is excluded once a bound is set. */
export function matchesRange(
  range: NumberRange | undefined,
  value: number | null | undefined
): boolean {
  if (!range) return true
  if (value == null || !Number.isFinite(value)) return false
  if (range.min !== undefined && value < range.min) return false
  if (range.max !== undefined && value > range.max) return false
  return true
}

/** Case-insensitive substring over any of the given fields. */
export function matchesText(
  query: string | undefined,
  ...haystack: (string | null | undefined)[]
): boolean {
  if (!query) return true
  const needle = query.toLowerCase()
  return haystack.some((field) => (field ?? '').toLowerCase().includes(needle))
}

export interface DateBounds {
  from?: Date
  to?: Date
}

/**
 * Inclusive date-range match against an ISO timestamp.
 *
 * Bounds snap to the LOCAL day: `from` to 00:00:00.000 and `to` to 23:59:59.999. The venue runs at
 * UTC+7, so comparing against the raw picker values (which carry the current time of day) would
 * drop everything created earlier today, and comparing against UTC day edges would shift the
 * whole window by seven hours.
 *
 * A row with no timestamp is excluded once either bound is set — it cannot be shown to fall inside
 * a window, and including it would quietly pad a filtered export.
 */
export function matchesDateRange(
  bounds: DateBounds | undefined,
  iso: string | null | undefined
): boolean {
  if (!bounds || (!bounds.from && !bounds.to)) return true
  if (!iso) return false
  const at = new Date(iso)
  if (Number.isNaN(at.getTime())) return false
  if (bounds.from && at < startOfDay(bounds.from)) return false
  if (bounds.to && at > endOfDay(bounds.to)) return false
  return true
}

/** Reads better than a five-line `&&` chain when a predicate has many clauses. */
export function allOf(...results: boolean[]): boolean {
  return results.every(Boolean)
}
