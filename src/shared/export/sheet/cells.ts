import type { CellValue } from '@/shared/export'
import { toNumberCell } from '@/shared/export'
import type { FilterOption } from '@/shared/filters'

/**
 * The small conversions every export sheet performs, in one place.
 *
 * Two rules run through all of them, and both exist to keep the file re-importable:
 *
 * - Booleans go out as the literal `'true'` / `'false'` the importer's `BOOL_VALUES` enum accepts,
 *   never as `TRUE`, `1`, or Excel's own boolean type.
 * - Anything naming another row goes out as a NAME, not an id. The importers resolve relations by
 *   name, so an exported `branch_id` would fail every row on re-upload.
 */

/** The delimiter the importers split multi-value cells on. */
export const LIST_SEPARATOR = '; '

export function textCell(value: string | null | undefined): string {
  return value ?? ''
}

export function boolCell(value: boolean | null | undefined): string {
  return value ? 'true' : 'false'
}

/** Numbers stay numbers — see `shared/export/number-cell.ts` for why that matters. */
export function numberCell(value: number | null | undefined): CellValue {
  return toNumberCell(value)
}

/** Ids → names, dropping any whose row has since been deleted out from under this one. */
export function namesCell(
  ids: readonly string[] | null | undefined,
  names: ReadonlyMap<string, string>
): string {
  return (ids ?? [])
    .map((id) => names.get(id))
    .filter((name): name is string => Boolean(name))
    .join(LIST_SEPARATOR)
}

/**
 * The same fold over a MACHINE-KEY map — `branches_barcodes` beside `branches`.
 *
 * Mechanically {@link namesCell}, but the map is OPTIONAL, which is the real difference: the
 * `*Barcodes` lookups are only populated by the pages that need them, and a sheet reading one it
 * was not given writes a blank key cell rather than failing. That is safe in a way a missing NAME
 * would not be — the two cells are unioned by id on the way back in, so a key cell listing fewer
 * branches than the names beside it still resolves to the same set.
 */
export function keysCell(
  ids: readonly string[] | null | undefined,
  keys: ReadonlyMap<string, string> | undefined
): string {
  return keys ? namesCell(ids, keys) : ''
}

/** {@link nameCell} for the key half of a pair — same optional-map rule as {@link keysCell}. */
export function keyCell(
  id: string | null | undefined,
  keys: ReadonlyMap<string, string> | undefined
): string {
  return keys ? nameCell(id, keys) : ''
}

export function listCell(values: readonly string[] | null | undefined): string {
  return (values ?? []).filter(Boolean).join(LIST_SEPARATOR)
}

export function nameCell(
  id: string | null | undefined,
  names: ReadonlyMap<string, string>
): string {
  return id ? (names.get(id) ?? '') : ''
}

// ── Option builders ─────────────────────────────────────────────────────────────────────────

const byLabel = (a: FilterOption, b: FilterOption): number =>
  a.label.localeCompare(b.label)

/** A lookup map as options, sorted by what the operator reads rather than by id. */
export function optionsFromMap(
  names: ReadonlyMap<string, string>
): FilterOption[] {
  return [...names.entries()]
    .map(([value, label]) => ({ value, label }))
    .sort(byLabel)
}

/**
 * Distinct values scraped off the loaded rows.
 *
 * The only way to enumerate a free-text column: a `String` column with no table behind it has
 * nothing to look up — the options are whatever the org has actually typed.
 */
export function optionsFromRows<TRow>(
  rows: readonly TRow[],
  pick: (row: TRow) => string | null | undefined
): FilterOption[] {
  const seen = new Set<string>()
  for (const row of rows) {
    const value = pick(row)?.trim()
    if (value) seen.add(value)
  }
  return [...seen].map((value) => ({ value, label: value })).sort(byLabel)
}

/** The same, for a column holding a list (tags). */
export function optionsFromRowLists<TRow>(
  rows: readonly TRow[],
  pick: (row: TRow) => readonly string[] | null | undefined
): FilterOption[] {
  const seen = new Set<string>()
  for (const row of rows) {
    for (const value of pick(row) ?? []) {
      const trimmed = value?.trim()
      if (trimmed) seen.add(trimmed)
    }
  }
  return [...seen].map((value) => ({ value, label: value })).sort(byLabel)
}

/**
 * `PENDING_REVIEW` → `Pending review`. The fallback for wire tokens with no translation anywhere.
 *
 * Deliberately not applied to the exported CELL, only to the picker: the spreadsheet carries the
 * raw token, because that is what the importer reads back.
 */
export function humanizeToken(token: string): string {
  const spaced = token.replace(/_/g, ' ').toLowerCase()
  return spaced.charAt(0).toUpperCase() + spaced.slice(1)
}

/**
 * A fixed vocabulary as options. `labelKey` names the module bundle entry holding the translation;
 * when it returns the key unchanged (i18next's miss behaviour) the humanized token is used, so a
 * vocabulary nobody has translated still reads properly rather than shouting.
 */
export function tokenOptions(
  tokens: readonly string[],
  t: (key: string) => string,
  labelKey?: (token: string) => string
): FilterOption[] {
  return tokens.map((value) => {
    if (!labelKey) return { value, label: humanizeToken(value) }
    const key = labelKey(value)
    const translated = t(key)
    return {
      value,
      label: translated === key ? humanizeToken(value) : translated,
    }
  })
}
