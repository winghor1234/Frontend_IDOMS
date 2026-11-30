/**
 * Shared parsing for entity ids arriving through a URL search param.
 *
 * WHY THIS EXISTS — TanStack Router's `defaultParseSearch` runs every value through
 * router-core's `toValue()`, which coerces any canonical numeric string to a NUMBER before
 * `validateSearch` ever sees it:
 *
 *   `?branch_id=1042`  → raw.branch_id === 1042   (number)
 *   `?branch_id=clx3…` → raw.branch_id === 'clx3…' (string)
 *
 * Entity ids are `BigInt @default(autoincrement())` on the backend and reach the client as
 * decimal strings, so they now hit the first branch. Every list route guarded its id filters
 * with `typeof raw.x === 'string'`, which was universally true for cuids and is now false —
 * so the filter is dropped SILENTLY: the page renders unfiltered, with no error, no console
 * warning, and no build failure.
 *
 * It does not reproduce by clicking around the app, because `stringifySearchWith` re-quotes
 * values on the way out (`?branch_id=%221042%22`), and a quoted string parses back as a
 * string. It only bites on a URL typed, bookmarked, shared, or generated outside the app —
 * which is exactly the traffic nobody QAs.
 *
 * Ids are normalised BACK to `string`, not kept as numbers: the wire format is a decimal
 * string (BigInt has no JSON form), and ids beyond 2^53 stay strings even in `toValue`
 * (`+str + '' === str` fails on precision loss), so a number-typed id would be inconsistent
 * at exactly the magnitude where it matters most.
 */

/**
 * Normalise one id search param to its string form, or `undefined` when absent/unusable.
 * Accepts the number the router may hand us and the string it hands us otherwise.
 */
export function parseIdSearchParam(raw: unknown): string | undefined {
  if (typeof raw === 'number') {
    // Reject non-integers and the out-of-range values `toValue` can still produce.
    return Number.isSafeInteger(raw) && raw > 0 ? String(raw) : undefined
  }
  if (typeof raw === 'string') {
    const trimmed = raw.trim()
    return trimmed === '' ? undefined : trimmed
  }
  return undefined
}

/**
 * Normalise a repeatable id param to a string array.
 *
 * `?branches=1&branches=2` arrives as an array, but a SINGLE `?branches=1` arrives as one
 * scalar — and, post-migration, as a number. A `typeof v === 'string' ? [v] : []` guard
 * therefore drops the one-value case while the two-value case keeps working, which reads as
 * "filtering by two branches works but filtering by one doesn't".
 */
export function parseIdArraySearchParam(raw: unknown): string[] | undefined {
  const source = Array.isArray(raw) ? raw : [raw]
  const ids = source
    .map(parseIdSearchParam)
    .filter((v): v is string => v !== undefined)
  return ids.length > 0 ? ids : undefined
}
