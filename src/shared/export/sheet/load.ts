import type { PaginatedApiResponse } from '@/core/types/api'
import { fetchAllPages } from '@/shared/export'

import type { ExportFetchContext, ExportLoadResult } from './export-sheet'

/**
 * Turning a module's `list()` into a "give me everything" loader.
 *
 * A server-paginated list needs the same page loop for every sheet; this binds it to a module's
 * client function. Every list params type in the app is structurally `{ page?, limit?, ... }`, so
 * one signature covers all of them without any sheet having to know how the loop works.
 *
 * `limit` defaults to the shared bulk `PAGE_LIMIT` (500). Pass an explicit page size for a module
 * whose own list route caps lower and rejects anything past it, the same reason `offsetLoader`
 * below takes its own override for `/users`.
 */
export function pagedLoader<TRow>(
  list: (
    params: { page: number; limit: number },
    options?: { signal?: AbortSignal }
  ) => Promise<PaginatedApiResponse<TRow>>,
  limit?: number
): (ctx: ExportFetchContext) => Promise<ExportLoadResult> {
  return async ({ signal, onProgress }) => {
    const { rows, total, truncated } = await fetchAllPages<TRow>({
      // The signal reaches `fetch` itself, not just the gap between pages — untick an entity
      // mid-load and its in-flight request is cancelled rather than merely ignored.
      fetchPage: async (page, pageLimit, pageSignal) => {
        const res = await list(
          { page, limit: pageLimit },
          { signal: pageSignal }
        )
        return res.data
      },
      limit,
      onProgress,
      signal,
    })
    return { rows, total, truncated }
  }
}

/**
 * The loader for a PLATFORM list: `{ items, total, limit, offset }`, offset-based and unenveloped.
 *
 * `GET /users` is the list the export reads. It answers with a bare `{ items, total }` rather than
 * the `{ success, data: { items, pagination } }` envelope `pagedLoader` unwraps, and has no
 * `has_next` flag — both are synthesised here from `total` so the one page loop still serves it.
 *
 * The limit is pinned rather than inherited from `PAGE_LIMIT`: `/users` caps at the platform's
 * `MAX_LIMIT` of 100 and does not opt into the modules' bulk 500. That is fine at member-list
 * scale — a 300-person org is three requests.
 */
export function offsetLoader<TRow>(
  list: (
    params: { limit: number; offset: number },
    options?: { signal?: AbortSignal }
  ) => Promise<{ items: TRow[]; total: number }>,
  limit = 100
): (ctx: ExportFetchContext) => Promise<ExportLoadResult> {
  return async ({ signal, onProgress }) => {
    const { rows, total, truncated } = await fetchAllPages<TRow>({
      fetchPage: async (page, pageLimit, pageSignal) => {
        const offset = (page - 1) * pageLimit
        const res = await list(
          { limit: pageLimit, offset },
          { signal: pageSignal }
        )
        return {
          items: res.items,
          // Only `total` and `has_next` are read by `fetchAllPages`; the rest of `OffsetPageDTO`
          // is filled in so the shape is honest rather than half-built.
          pagination: {
            page,
            limit: pageLimit,
            total: res.total,
            pages: pageLimit > 0 ? Math.ceil(res.total / pageLimit) : 0,
            offset,
            has_next: offset + res.items.length < res.total,
            has_prev: page > 1,
          },
        }
      },
      limit,
      onProgress,
      signal,
    })
    return { rows, total, truncated }
  }
}

/**
 * The loader for an endpoint that returns everything in one response.
 *
 * For a small reference catalogue that answers `{ items, total }` with no pagination block at
 * all, because it is dozens of rows and was never worth paging.
 */
export function wholeListLoader<TRow>(
  list: () => Promise<{ data: { items: TRow[]; total: number } }>
): (ctx: ExportFetchContext) => Promise<ExportLoadResult> {
  return async ({ onProgress }) => {
    const { data } = await list()
    onProgress?.(data.items.length, data.total)
    return { rows: data.items, total: data.total, truncated: false }
  }
}
