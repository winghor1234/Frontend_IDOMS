import {
  defaultParseSearch,
  defaultStringifySearch,
  type SearchMiddleware,
} from '@tanstack/react-router'

/**
 * Lets a list page come back to the same page / filters / sort / page size after a round
 * trip through its detail, edit, create, trash, import… routes.
 *
 * WHY THIS EXISTS — every list keeps its table state in the URL
 * (`/modules/currencies?page=3&status=ACTIVE`), but the ~200 "back to list" links and
 * `navigate()` calls across the app (breadcrumbs, `DetailLayout` back arrow, sidebar, post-save
 * redirects) all build the BARE list path, so the user lands on page 1 with filters cleared.
 * Rather than touching every call site, the list state rides along in one search param on the
 * subtree's child routes and is put back by the list's own route — TanStack search middlewares
 * run on the DESTINATION route branch and receive the CURRENT location's search, so a
 * middleware on the routes is enough; `<Link>` hrefs go through the same chain.
 *
 * The param is `back`, and its value is the list's own relative URL:
 *
 *   /modules/currencies?page=3&status=ACTIVE            (the list)
 *   /modules/currencies/12/edit?back=%2Fmodules%2Fcurrencies%3Fpage%3D3%26status%3DACTIVE
 *   /modules/currencies/12?back=…                       (carried through Save → detail)
 *   → breadcrumb / back arrow / sidebar → /modules/currencies?page=3&status=ACTIVE
 *
 * The path part scopes the token to exactly ONE list (exact compare, never a prefix), so a
 * currencies token can never be applied to the branches list, and a nested list such as
 * `/modules/currencies/history` is its own scope. The token is never navigated to — it
 * is only compared against the route's literal list path and parsed with the router's own
 * `defaultParseSearch`, which also means numbers/strings round-trip exactly like a page reload.
 *
 * Wiring (one line per route file, see `route-exports/*.tsx`):
 *   list index route  → `search: { middlewares: [restoreListSearch('/modules/currencies')] }`
 *   every child route → `search: { middlewares: [carryListSearch('/modules/currencies')] }`
 *
 * Known limits: nested lists keep one scope each (a currency detail → its history list
 * does not remember the currencies page); layout tabs that are children of a list restore that
 * list when the user returns through them, which is intended.
 */

/** The search key that carries the list's relative URL through its child routes. */
export const LIST_RETURN_KEY = 'back' as const

/** Root-level params that live in every URL on their own and must never ride inside `back`. */
const NEVER_CAPTURED = new Set<string>([LIST_RETURN_KEY, 'lang'])

export type ListPath = `/${string}`
export type SearchRecord = Record<string, unknown>

export type CarryListSearchOptions = {
  /**
   * Where the navigation is being built FROM. Defaults to `window.location.pathname`, which
   * mirrors the router's own `latestLocation` — `<Link>` hrefs are built from the rendered
   * location after commit, and redirects run after an `await`, so the one-microtask lag of the
   * history adapter never matters here. Injectable for tests.
   */
  getPathname?: () => string
}

const defaultGetPathname = () =>
  typeof window === 'undefined' ? '' : window.location.pathname

export function trimTrailingSlash(path: string): string {
  const trimmed = path.replace(/\/+$/, '')
  return trimmed === '' ? '/' : trimmed
}

/**
 * The `back` token for a list at `listPath` with `search` — `'/modules/x?page=3'` — or
 * `undefined` when the list is at its defaults and there is nothing worth carrying.
 */
export function buildListReturn(
  listPath: ListPath,
  search: SearchRecord
): string | undefined {
  const carried: SearchRecord = {}
  for (const key of Object.keys(search)) {
    if (NEVER_CAPTURED.has(key) || search[key] === undefined) continue
    carried[key] = search[key]
  }
  const query = defaultStringifySearch(carried) // '' or '?a=b'
  return query ? `${listPath}${query}` : undefined
}

/**
 * The search a `back` token stands for — but only when its path part is exactly `listPath`.
 * Anything else (a foreign list's token, a non-string, garbage) yields `undefined`.
 */
export function parseListReturn(
  value: unknown,
  listPath: ListPath
): SearchRecord | undefined {
  if (typeof value !== 'string' || value === '') return undefined
  const q = value.indexOf('?')
  const path = trimTrailingSlash(q === -1 ? value : value.slice(0, q))
  if (path !== trimTrailingSlash(listPath)) return undefined
  if (q === -1) return {}
  return defaultParseSearch(value.slice(q)) as SearchRecord
}

/**
 * Middleware for every route UNDER a list (detail, edit, create, trash, import, …).
 *
 * - A link that sets `back` itself — even to `undefined` — wins (same `in` semantics as
 *   `retainSearchParams`, so `{ back: undefined }` is the way to drop it on purpose).
 * - Leaving the list itself: capture its current search into `back`.
 * - Moving between the list's children: carry the existing token through untouched.
 * - Coming from anywhere else, or holding another list's token: nothing.
 */
export function carryListSearch<TSearch extends object = SearchRecord>(
  listPath: ListPath,
  options: CarryListSearchOptions = {}
): SearchMiddleware<TSearch> {
  const getPathname = options.getPathname ?? defaultGetPathname
  const list = trimTrailingSlash(listPath)
  return ({ search, next }) => {
    const current = search as unknown as SearchRecord
    const result = next(search) as unknown as SearchRecord
    if (LIST_RETURN_KEY in result) return result as unknown as TSearch

    if (trimTrailingSlash(getPathname()) === list) {
      const token = buildListReturn(listPath, current)
      return (token
        ? { ...result, [LIST_RETURN_KEY]: token }
        : result) as unknown as TSearch
    }

    const token = current[LIST_RETURN_KEY]
    return (parseListReturn(token, listPath)
      ? { ...result, [LIST_RETURN_KEY]: token }
      : result) as unknown as TSearch
  }
}

/**
 * Middleware for the list's INDEX route.
 *
 * With a matching token on the current location, a bare link gets the whole saved search
 * back; a link that sets its own keys (customers' `search={{ editor }}`) keeps them on top.
 * Keys the link sets to `undefined` do NOT erase saved values: on `navigate()` the route's
 * own `validateSearch` runs inside `next()`, and validators such as reservations' return
 * `{ page: undefined, … }` for a bare navigation — a plain spread would clobber the page.
 * `back` itself is never returned, so list URLs stay clean. Without a matching token the
 * link's search is returned exactly as built.
 */
export function restoreListSearch<TSearch extends object = SearchRecord>(
  listPath: ListPath
): SearchMiddleware<TSearch> {
  return ({ search, next }) => {
    const current = search as unknown as SearchRecord
    const explicit = next(search) as unknown as SearchRecord
    const token =
      LIST_RETURN_KEY in explicit
        ? explicit[LIST_RETURN_KEY]
        : current[LIST_RETURN_KEY]
    const restored = parseListReturn(token, listPath)
    if (!restored) {
      if (!(LIST_RETURN_KEY in explicit)) return explicit as unknown as TSearch
      const { [LIST_RETURN_KEY]: _dropped, ...rest } = explicit
      return rest as unknown as TSearch
    }

    const out: SearchRecord = { ...restored }
    for (const key of Object.keys(explicit)) {
      if (key === LIST_RETURN_KEY) continue
      if (explicit[key] !== undefined || !(key in out)) out[key] = explicit[key]
    }
    return out as unknown as TSearch
  }
}
