/**
 * Parsers for a route's `validateSearch`: each takes an untrusted URL value and returns it typed,
 * or undefined when it is missing or invalid.
 */

/** One of a fixed list of values. */
export const oneOf = <T extends string | number>(
  list: readonly T[],
  v: unknown
): T | undefined => list.find((x) => x === v)

/**
 * Non-blank text, at most 120 characters. Not trimmed: a search box writes the URL while the
 * user types, and trimming would swallow the space they just typed.
 */
export const searchText = (v: unknown): string | undefined =>
  typeof v === 'string' && v.trim() ? v.slice(0, 120) : undefined

/** A positive whole page number. */
export const searchPage = (v: unknown): number | undefined => {
  const n = Number(v)
  return Number.isInteger(n) && n > 0 ? n : undefined
}

/** `?x=true` (the router may already have parsed it to a boolean). */
export const searchFlag = (v: unknown): true | undefined =>
  v === true || v === 'true' ? true : undefined

/** A date-only value `YYYY-MM-DD`. */
export const searchDate = (v: unknown): string | undefined =>
  typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : undefined

/** A numeric id (BigInt ids travel as decimal strings). */
export const searchId = (v: unknown): string | undefined =>
  (typeof v === 'string' || typeof v === 'number') && /^\d+$/.test(String(v))
    ? String(v)
    : undefined
