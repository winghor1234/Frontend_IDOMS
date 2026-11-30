import type { useReactTable } from '@tanstack/react-table'

import { PAGE_SIZE_OPTIONS } from './page-size-options'
import { PaginationBar } from './pagination-bar'

export interface DataTablePaginationProps<TData = unknown> {
  table: ReturnType<typeof useReactTable<TData>>
  pageCount: number
  totalCount: number
  /** Override the "rows per page" choices. Defaults to the app-wide `PAGE_SIZE_OPTIONS`. */
  pageSizeOptions?: readonly number[]
}

export function DataTablePagination<TData = unknown>({
  table,
  pageCount,
  totalCount,
  pageSizeOptions = PAGE_SIZE_OPTIONS,
}: DataTablePaginationProps<TData>) {
  const { pageIndex, pageSize } = table.getState().pagination

  // Only drive the table's own state here — `useControlledPagination`'s handler behind
  // `table.setPageIndex` is what notifies `onPaginationChange`, exactly once per pager
  // action. Calling it directly here too once made every page click fire it twice,
  // double-navigating and double-fetching per click.
  const goToPage = (page: number) => {
    table.setPageIndex(page - 1)
  }

  // `table.setPageSize` recomputes pageIndex to keep the same row visible
  // (floor(oldPageIndex * oldPageSize / newPageSize)) — e.g. going from page 2 @20
  // to @10 lands on internal pageIndex 2 ("page 3"). Every caller's onPaginationChange
  // ignores that and resets to page 1 instead (see e.g. useMenuListHandlers), so the
  // parent would be told "page 3" and immediately answer "page 1". Setting both fields
  // at once skips TanStack's row-preserving pageIndex entirely, so the one request the
  // parent hears is the one it will honour.
  const changePageSize = (size: number) => {
    table.setPagination({ pageIndex: 0, pageSize: size })
  }

  return (
    <PaginationBar
      page={pageIndex + 1}
      pageCount={pageCount || 1}
      totalCount={totalCount}
      onPageChange={goToPage}
      pageSize={pageSize}
      pageSizeOptions={pageSizeOptions}
      onPageSizeChange={changePageSize}
    />
  )
}
