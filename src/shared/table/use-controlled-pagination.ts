import {
  functionalUpdate,
  type OnChangeFn,
  type PaginationState,
} from '@tanstack/react-table'
import * as React from 'react'

export type UseControlledPaginationArgs = {
  pageIndex: number
  pageSize: number
  onPaginationChange?: (pagination: PaginationState) => void
}

/**
 * The pagination state behind `DataTable` and `DataCardGrid`, with the one rule that keeps
 * a URL-driven list from looping: **only the pager reports to the parent, never the sync.**
 *
 * The state has two writers. The parent's `pageIndex`/`pageSize` props (the URL, on every
 * list page) are synced INTO it so a reset from outside — "page 1 after a filter change" —
 * reaches the footer. The pager writes through TanStack's `table.setPageIndex()` /
 * `table.setPagination()`, which land in `onTablePaginationChange` below; that is the only
 * path that calls `onPaginationChange`, so a parent-driven change can never be echoed back.
 *
 * The previous design notified from an effect whenever the internal state differed from
 * the props. That also fires on the render where a prop change lands, because the internal
 * state only catches up one render later: searching from page 3 reset the URL to page 1,
 * the effect saw internal `pageIndex: 2` ≠ prop `0` and reported the stale index as a fresh
 * request, the list handler wrote `page=3` back into the URL, the URL reset it again — a
 * ping-pong that pegged the tab. Every module table wrapper passes an inline arrow, so that
 * effect re-ran on every render and the loop was reachable from any list on page ≥ 2.
 */
export function useControlledPagination({
  pageIndex,
  pageSize,
  onPaginationChange,
}: UseControlledPaginationArgs) {
  const [pagination, setPagination] = React.useState<PaginationState>({
    pageIndex,
    pageSize,
  })

  React.useEffect(() => {
    setPagination((prev) =>
      prev.pageIndex === pageIndex && prev.pageSize === pageSize
        ? prev
        : { pageIndex, pageSize }
    )
  }, [pageIndex, pageSize])

  // Mirrors for the handler below, so it stays identity-stable yet resolves TanStack's
  // functional updaters (`nextPage`, `setPageIndex(old => …)`) against the current page —
  // including one the URL just set, which the state effect above has already applied by
  // the time any click can arrive.
  const latest = React.useRef(pagination)
  React.useEffect(() => {
    latest.current = pagination
  }, [pagination])
  const notify = React.useRef(onPaginationChange)
  React.useEffect(() => {
    notify.current = onPaginationChange
  }, [onPaginationChange])

  const onTablePaginationChange = React.useCallback<
    OnChangeFn<PaginationState>
  >((updater) => {
    const prev = latest.current
    const next = functionalUpdate(updater, prev)
    if (next.pageIndex === prev.pageIndex && next.pageSize === prev.pageSize)
      return
    latest.current = next
    setPagination(next)
    notify.current?.(next)
  }, [])

  return { pagination, onTablePaginationChange }
}
