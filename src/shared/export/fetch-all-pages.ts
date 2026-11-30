/**
 * Paging a modules list endpoint to exhaustion.
 *
 * Every `/api/v1/modules/*` list is paginated, so "export everything" is unavoidably N requests.
 * This is the one place that loop lives.
 *
 * It fetches page 1 alone, reads `pagination.total` to learn how many pages there are, then
 * requests the rest through the SHARED `exportLimiter` — never a pool of its own. The earlier
 * version was strictly sequential on the grounds that twenty concurrent requests at one endpoint
 * turns an export into an incident. That is still true of twenty; it was never an argument for
 * one at a time. What makes the difference safe is the cap being global (see `concurrency.ts`):
 * nine entities paging at once put at most six requests on the wire BETWEEN them, a bound the
 * serial version never offered — it just had nine separate ones.
 *
 * `total` can lie if rows are written mid-export, so whatever the parallel pass leaves behind is
 * finished by the same serial `has_next` walk this always used.
 */

import type { OffsetPageDTO } from '@/core/types/api'

import { exportLimiter } from './concurrency'

/** The most rows one entity may contribute before the fetch stops and says so. */
export const MAX_ROWS_PER_ENTITY = 20_000

/**
 * Rows per request.
 *
 * 500, not the `LIMIT_MAX` of 100 every other list uses: the eight export list endpoints opt into
 * `LIMIT_MAX_BULK` precisely so this can be 500. At 2 000 rows that is 4 requests instead of 20,
 * and a full nine-entity export costs the backend ~36 queries instead of ~180.
 */
export const PAGE_LIMIT = 500

export interface FetchAllPagesResult<T> {
  rows: T[]
  /**
   * True when {@link MAX_ROWS_PER_ENTITY} stopped the loop before the last page.
   *
   * Surfaced rather than swallowed: a workbook that quietly contains the first 20 000 of 34 000
   * products reads exactly like a complete one, and is worse than no workbook at all.
   */
  truncated: boolean
  /** Server-reported total, for "128 of 402" and for detecting the truncation above. */
  total: number
  /** True when an abort cut the fetch short. Rows collected before it are still returned. */
  aborted: boolean
}

type Page<T> = { items: T[]; pagination: OffsetPageDTO }

export interface FetchAllPagesOptions<T> {
  /** One page. `page` is 1-indexed, matching every modules list schema. */
  fetchPage: (
    page: number,
    limit: number,
    signal?: AbortSignal
  ) => Promise<Page<T>>
  limit?: number
  maxRows?: number
  /** Called as pages land with the running count, for per-entity progress. */
  onProgress?: (loaded: number, total: number) => void
  /** Aborts in flight — a deselected entity should stop costing requests immediately. */
  signal?: AbortSignal
}

/**
 * An abort is a deliberate stop, not a failure.
 *
 * `fetch` rejects with a `DOMException` named `AbortError`, and letting that propagate would put
 * the entity's section into an error state for doing exactly what the user asked.
 */
function isAbort(err: unknown): boolean {
  return err instanceof Error && err.name === 'AbortError'
}

export async function fetchAllPages<T>(
  options: FetchAllPagesOptions<T>
): Promise<FetchAllPagesResult<T>> {
  const {
    fetchPage,
    limit = PAGE_LIMIT,
    maxRows = MAX_ROWS_PER_ENTITY,
    onProgress,
    signal,
  } = options

  const rows: T[] = []
  let total = 0
  let aborted = false

  const done = (): FetchAllPagesResult<T> => ({
    rows: rows.length > maxRows ? rows.slice(0, maxRows) : rows,
    truncated:
      rows.length >= maxRows && (total > maxRows || rows.length > maxRows),
    total: total || rows.length,
    aborted,
  })

  const get = async (page: number): Promise<Page<T> | null> => {
    if (signal?.aborted || aborted) return null
    try {
      return await exportLimiter.run(() => fetchPage(page, limit, signal))
    } catch (err) {
      if (!isAbort(err)) throw err
      aborted = true
      return null
    }
  }

  const first = await get(1)
  if (!first) return done()
  total = first.pagination.total
  rows.push(...first.items)
  onProgress?.(rows.length, total)

  let nextPage = 2
  let hasNext = first.pagination.has_next && first.items.length > 0

  // Parallel pass. Only possible when the server reported a `total` to divide into pages.
  if (hasNext && total > 0) {
    const pageCount = Math.ceil(Math.min(total, maxRows) / limit)
    const numbers = Array.from({ length: pageCount - 1 }, (_, i) => i + 2)
    const landed = new Array<T[] | null>(numbers.length).fill(null)

    await Promise.all(
      numbers.map(async (page, index) => {
        const res = await get(page)
        landed[index] = res?.items ?? []
        if (index === numbers.length - 1 && res)
          hasNext = res.pagination.has_next
        // Progress climbs as pages LAND, so it moves out of page order. It is a count rather
        // than a position, so that reads fine — and the alternative is silence until the end.
        onProgress?.(
          rows.length + landed.reduce((n, p) => n + (p?.length ?? 0), 0),
          total
        )
      })
    )

    for (const items of landed) if (items) rows.push(...items)
    nextPage = pageCount + 1
    if (numbers.length === 0) hasNext = first.pagination.has_next
  }

  // Serial tail. Covers both the no-`total` case and a `total` that went stale because rows were
  // written while the export ran.
  while (hasNext && !aborted && rows.length < maxRows) {
    const res = await get(nextPage)
    if (!res || res.items.length === 0) break
    rows.push(...res.items)
    total = res.pagination.total || total
    hasNext = res.pagination.has_next
    onProgress?.(rows.length, total)
    nextPage += 1
  }

  return done()
}
