/**
 * The one place a table's "rows per page" options are defined. `DataTablePagination`
 * renders this as its default; every module route guard that validates a `?limit=` URL
 * param imports it too, so the dropdown and the validator can never drift the way the
 * per-module copies used to (some modules quietly grew their own `100`/`200` while the
 * dropdown itself still capped out at 50).
 */
export const PAGE_SIZE_OPTIONS_TUPLE = [
  10, 20, 30, 40, 50, 100, 150, 200,
] as const

export type PageSizeOption = (typeof PAGE_SIZE_OPTIONS_TUPLE)[number]

// Widened to `readonly number[]`: callers compare against a parsed `Number(raw.limit)`,
// and `ReadonlyArray<10 | 20 | ...>.includes` only accepts those literals, not `number`.
export const PAGE_SIZE_OPTIONS: readonly number[] = PAGE_SIZE_OPTIONS_TUPLE

/** A `?limit=` value is trusted only if it's one of the allowed options; otherwise fall through to the caller's default. */
export function parseLimit(
  raw: unknown,
  options: readonly number[] = PAGE_SIZE_OPTIONS
): number | undefined {
  const n = Number(raw)
  return options.includes(n) ? n : undefined
}
