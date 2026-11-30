import {
  type ColumnDef,
  type ColumnFiltersState,
  flexRender,
  getCoreRowModel,
  getExpandedRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  type PaginationState,
  type Row,
  type RowSelectionState,
  type SortingState,
  type Updater,
  useReactTable,
} from '@tanstack/react-table'
import {
  ArrowDownIcon,
  ArrowUpDownIcon,
  ArrowUpIcon,
  ChevronDownIcon,
  ChevronRightIcon,
} from 'lucide-react'
import * as React from 'react'
import { useTranslation } from 'react-i18next'
import { useIsMobile } from '@/core/hooks/use-mobile'
import { cn } from '@/core/utils/cn'
import { Button } from '@/shared/components/ui/button'
import { Skeleton } from '@/shared/components/ui/skeleton'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/shared/components/ui/table'
import { ExpandAllButton } from '@/shared/table/expand-all-button'
import { MobileCardList } from '@/shared/table/mobile-card-list'
import { MobileCardListCustom } from '@/shared/table/mobile-card-list-custom'
import { useControlledPagination } from '@/shared/table/use-controlled-pagination'
import { useExpandAll } from '@/shared/table/use-expand-all'
import { DataTablePagination } from './data-table-pagination'

// Utility functions for creating columns
export function createSortableColumn<TData>(
  accessorKey: keyof TData,
  header: string,
  options: {
    size?: number
    cell?: (props: {
      row: { getValue: (key: string) => unknown; original: TData }
    }) => React.ReactNode
  } = {}
): ColumnDef<TData, unknown> {
  return {
    accessorKey: accessorKey as string,
    header,
    size: options.size,
    cell:
      options.cell ||
      (({ row }) => <div>{String(row.getValue(accessorKey as string))}</div>),
    enableSorting: true,
    enableColumnFilter: false,
  }
}

export function createFilterableColumn<TData>(
  accessorKey: keyof TData,
  header: string,
  options: {
    size?: number
    cell?: (props: {
      row: { getValue: (key: string) => unknown; original: TData }
    }) => React.ReactNode
  } = {}
): ColumnDef<TData, unknown> {
  return {
    accessorKey: accessorKey as string,
    header,
    size: options.size,
    cell:
      options.cell ||
      (({ row }) => <div>{String(row.getValue(accessorKey as string))}</div>),
    enableSorting: false,
    enableColumnFilter: true,
  }
}

export function createSelectableColumn<TData>(
  accessorKey: keyof TData,
  header: string,
  options: {
    size?: number
    cell?: (props: {
      row: { getValue: (key: string) => unknown; original: TData }
    }) => React.ReactNode
  } = {}
): ColumnDef<TData, unknown> {
  return {
    accessorKey: accessorKey as string,
    header,
    size: options.size,
    cell:
      options.cell ||
      (({ row }) => <div>{String(row.getValue(accessorKey as string))}</div>),
    enableSorting: true,
    enableColumnFilter: true,
  }
}

export function createExpandableColumn<TData>(
  header = 'Expand',
  options: {
    size?: number
    cell?: (props: {
      row: { getValue: (key: string) => unknown; original: TData }
    }) => React.ReactNode
  } = {}
): ColumnDef<TData, unknown> {
  return {
    id: 'expand',
    header,
    size: options.size || 50,
    cell:
      options.cell ||
      (({ row }) => (
        <Button
          variant="ghost"
          size="sm"
          onClick={() => row.toggleExpanded()}
          className="h-8 w-8 p-0"
        >
          {row.getIsExpanded() ? (
            <ChevronDownIcon className="h-4 w-4" />
          ) : (
            <ChevronRightIcon className="h-4 w-4" />
          )}
        </Button>
      )),
    enableSorting: false,
    enableColumnFilter: false,
  }
}

// Props interfaces
export interface DataTableProps<TData, TValue> {
  columns: ColumnDef<TData, TValue>[]
  data: TData[]
  totalCount?: number
  isLoading?: boolean
  /** Backwards-compatible alias for isLoading */
  loading?: boolean
  pageSize?: number
  pageIndex?: number
  onPaginationChange?: (pagination: PaginationState) => void
  sortBy?: string
  sortOrder?: 'asc' | 'desc'
  onSortingChange?: (sorting: SortingState) => void
  onColumnFiltersChange?: (filters: ColumnFiltersState) => void

  onRowSelectionChange?: (selection: RowSelectionState) => void
  enableSorting?: boolean
  enableFiltering?: boolean
  enableRowSelection?: boolean
  enablePagination?: boolean

  noDataMessage?: string
  /** Backwards-compatible alias for noDataMessage */
  emptyMessage?: string
  /** Provide stable IDs for row keys/selection */
  keyExtractor?: (row: TData) => string
  className?: string
  renderExpandedContent?: (row: {
    original: TData
    getValue: (key: string) => unknown
  }) => React.ReactNode
  /**
   * Return this row's children to make it expandable as real sub-rows (rendered as ordinary
   * per-column rows, indistinguishable from a top-level row) rather than the single
   * `renderExpandedContent` detail panel below it. Return `undefined`/`[]` for a leaf row.
   */
  getSubRows?: (row: TData) => TData[] | undefined
  /**
   * Start every expandable row open, and keep paging forward to open pages. See
   * `useExpandAll` for why this is an explicit per-row record rather than `ExpandedState`'s
   * literal `true`.
   */
  defaultExpandedAll?: boolean
  /** Extra class(es) for one row's `<tr>` — e.g. to tint a group row or style by its status. */
  getRowClassName?: (row: Row<TData>) => string | undefined
  /**
   * Render a row that HAS sub-rows (`row.subRows.length > 0`) as one cell spanning every
   * column, instead of the normal per-column cells — the "band" a group's roll-up sits in.
   * Leaf rows (no sub-rows) always render normally, chevron and all, even when this is set.
   */
  renderGroupRow?: (row: Row<TData>) => React.ReactNode
  /** Custom card renderer for mobile; when provided, used instead of column-based mobile list */
  renderMobileCard?: (item: TData) => React.ReactNode
  /**
   * Viewport width (px) below which the card list replaces the table. Defaults to the
   * app-wide 768. A table too wide for the tablet band beside the sidebar can raise it to
   * 1024 rather than overflow its container there.
   */
  mobileBreakpoint?: number
  /**
   * Pin the last column (typically row actions) to the right edge so it stays visible
   * when the table overflows horizontally. Desktop only; assumes the table sits on
   * `bg-card`. Opt-in and backward-compatible.
   */
  stickyLastColumn?: boolean
  /** Forwarded to `DataTablePagination` — override the "rows per page" choices. */
  pageSizeOptions?: readonly number[]
}

// mobile list moved to `mobile-card-list.tsx` and `mobile-card-list-custom.tsx`

// Empty, never `[{ id: '' }]`: TanStack looks every entry up by id and logs on a phantom one.
function toSortingState(
  sortBy: string | undefined,
  sortOrder: 'asc' | 'desc' | undefined
): SortingState {
  return sortBy ? [{ id: sortBy, desc: sortOrder === 'desc' }] : []
}

// Main DataTable component
export function DataTable<TData, TValue>({
  columns,
  data,
  totalCount = 0,
  isLoading = false,
  loading,
  pageSize = 10,
  pageIndex = 0,
  onPaginationChange,
  sortBy,
  sortOrder,
  onSortingChange,
  onColumnFiltersChange,
  onRowSelectionChange,
  enableSorting = true,
  enableFiltering = true,
  enableRowSelection = true,
  enablePagination = true,
  noDataMessage = 'No data available',
  emptyMessage,
  keyExtractor,
  className,
  renderExpandedContent,
  getSubRows,
  defaultExpandedAll = false,
  getRowClassName,
  renderGroupRow,
  renderMobileCard,
  mobileBreakpoint,
  stickyLastColumn = false,
  pageSizeOptions,
}: DataTableProps<TData, TValue>) {
  const { t } = useTranslation()
  const isMobile = useIsMobile(mobileBreakpoint)
  const resolvedIsLoading = loading ?? isLoading
  const resolvedNoDataMessage = emptyMessage ?? noDataMessage
  const [rowSelection, setRowSelection] = React.useState<RowSelectionState>({})
  const { expanded, setExpanded, ...expand } = useExpandAll({
    data,
    getSubRows,
    keyExtractor,
    defaultExpandedAll,
  })
  // Only grouped tables get the bulk control, and only once a page actually holds a group.
  const showExpandStrip = Boolean(getSubRows) && expand.groupCount > 0
  const [columnFilters, setColumnFilters] = React.useState<ColumnFiltersState>(
    []
  )
  const [sorting, setSorting] = React.useState<SortingState>(() =>
    toSortingState(sortBy, sortOrder)
  )

  // Props sync in, only the pager reports out — see `useControlledPagination` for why the
  // old "notify whenever internal ≠ props" effect looped a list searched from page ≥ 2.
  const { pagination, onTablePaginationChange } = useControlledPagination({
    pageIndex,
    pageSize,
    onPaginationChange,
  })

  // The `|| 10` guards a zero/NaN pageSize, so it must sit INSIDE the divisor. Written as
  // `totalCount / Number(pageSize) || 10` it binds as `(totalCount / pageSize) || 10`,
  // which makes an empty result set (0 / 50 === 0, falsy) report 10 pages — every list in
  // the app showed "Page 1 of 10" whenever a filter matched nothing.
  const pageCount = Math.ceil(totalCount / (Number(pageSize) || 10))

  // Sync controlled sortBy/sortOrder INTO internal state, the twin of the pagination sync
  // in `useControlledPagination`. `sorting` is otherwise only seeded once at mount, so a
  // list whose sort is also driven from OUTSIDE the table — a Sort dropdown writing the
  // same `?sort=` param — left the header arrow pointing at whatever was sorted when the
  // table first rendered.
  React.useEffect(() => {
    setSorting((prev) => {
      const next = toSortingState(sortBy, sortOrder)
      if (prev[0]?.id === next[0]?.id && prev[0]?.desc === next[0]?.desc)
        return prev
      return next
    })
  }, [sortBy, sortOrder])

  // Only a header click reports out. An earlier "notify whenever internal ≠ props" effect
  // ran in the same commit as the sync above, saw the STALE internal state against the NEW
  // props, and pushed the old sort straight back into the URL — so an external Sort menu
  // set `?sort=-current_stock` and the table immediately cleared it again. Same shape as
  // `useControlledPagination`: props sync in, the user's own action reports out.
  const sortingRef = React.useRef(sorting)
  sortingRef.current = sorting
  const onSortingChangeRef = React.useRef(onSortingChange)
  onSortingChangeRef.current = onSortingChange
  const handleTableSortingChange = React.useCallback(
    (updater: Updater<SortingState>) => {
      const next =
        typeof updater === 'function' ? updater(sortingRef.current) : updater
      setSorting(next)
      onSortingChangeRef.current?.(next)
    },
    []
  )

  // Sticky right-pinned last column (opt-in). Body cells mirror the row's hover/selected
  // background so the pinned cell doesn't seam; the header sits above with a higher z.
  const stickyHeadClass = stickyLastColumn
    ? 'sticky right-0 z-20 bg-card border-l border-border'
    : undefined
  const stickyCellClass = stickyLastColumn
    ? 'sticky right-0 z-10 bg-card border-l border-border group-hover/dtrow:bg-muted/50 group-data-[state=selected]/dtrow:bg-muted'
    : undefined

  React.useEffect(() => {
    if (onColumnFiltersChange) {
      onColumnFiltersChange(columnFilters)
    }
  }, [columnFilters, onColumnFiltersChange])

  React.useEffect(() => {
    if (onRowSelectionChange) {
      onRowSelectionChange(rowSelection)
    }
  }, [rowSelection, onRowSelectionChange])

  const rowId: ((row: TData) => string) | undefined = keyExtractor
    ? (row) => keyExtractor(row)
    : undefined

  const table = useReactTable({
    data,
    columns,
    state: {
      rowSelection,
      expanded,
      columnFilters,
      sorting,
      pagination,
    },
    getRowId: rowId,
    getSubRows,
    enableRowSelection: enableRowSelection,
    enableExpanding: true,
    enableSorting,
    enableFilters: enableFiltering,
    onRowSelectionChange: setRowSelection,
    onExpandedChange: setExpanded,
    onColumnFiltersChange: setColumnFilters,
    onSortingChange: handleTableSortingChange,
    onPaginationChange: onTablePaginationChange,
    getCoreRowModel: getCoreRowModel(),
    getExpandedRowModel: getExpandedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    getSortedRowModel: getSortedRowModel(),
    manualPagination: !!onPaginationChange,
    manualSorting: !!onSortingChange,
    manualFiltering: !!onColumnFiltersChange,
    pageCount,
  })

  return (
    <div className={className}>
      {/* Mobile Card List View */}
      {isMobile ? (
        <div className="min-w-0">
          {renderMobileCard ? (
            <MobileCardListCustom
              data={data}
              isLoading={resolvedIsLoading}
              pageSize={pageSize}
              noDataMessage={resolvedNoDataMessage}
              renderCard={renderMobileCard}
            />
          ) : (
            <MobileCardList
              columns={columns as ColumnDef<TData, unknown>[]}
              data={data}
              isLoading={resolvedIsLoading}
              pageSize={pageSize}
              noDataMessage={resolvedNoDataMessage}
              renderExpandedContent={renderExpandedContent}
              keyExtractor={keyExtractor}
            />
          )}

          {enablePagination && (
            <DataTablePagination<TData>
              table={table}
              pageCount={pageCount}
              totalCount={totalCount}
              pageSizeOptions={pageSizeOptions}
            />
          )}
        </div>
      ) : (
        /* Desktop Table View */
        <>
          {/* Chrome for the grouped table, banded into the top of the card the caller draws
              via `className`. Deliberately OUTSIDE the scroll container below, so it stays put
              while the table scrolls sideways; `rounded-t-lg` because that card is
              `rounded-lg` without `overflow-hidden`, so a tinted first child would otherwise
              square off its corners. The table container below drops its own top edge to
              match — see the `showExpandStrip` branch on it. */}
          {showExpandStrip && (
            <div className="flex items-center justify-between gap-3 rounded-t-lg bg-muted/40 px-3 py-2">
              <p
                role="status"
                className="text-muted-foreground text-xs tabular-nums"
              >
                {t('dataTable.expandedSummary', {
                  count: expand.expandedCount,
                  total: expand.groupCount,
                })}
              </p>
              <ExpandAllButton api={expand} />
            </div>
          )}
          <div
            className={cn(
              'overflow-x-auto border [.border]:rounded-lg',
              // The strip already carries the card's rounded top edge and butts straight up
              // against this container, so keeping its own top border and top radius would
              // draw a second rule and notch the corners in from the strip's.
              showExpandStrip &&
                'rounded-t-none border-t-0 [.border]:rounded-t-none'
            )}
          >
            <Table>
              <TableHeader>
                {table.getHeaderGroups().map((headerGroup) => (
                  <TableRow key={headerGroup.id}>
                    {headerGroup.headers.map((header, headerIndex) => {
                      const isLastHeader =
                        headerIndex === headerGroup.headers.length - 1
                      return (
                        <TableHead
                          key={header.id}
                          style={{ width: header.getSize() }}
                          className={isLastHeader ? stickyHeadClass : undefined}
                          aria-sort={
                            header.column.getCanSort()
                              ? ((
                                  {
                                    asc: 'ascending',
                                    desc: 'descending',
                                  } as const
                                )[header.column.getIsSorted() as string] ??
                                'none')
                              : undefined
                          }
                        >
                          {header.isPlaceholder ? null : (
                            <div className="flex items-center">
                              {header.column.getCanSort() ? (
                                <button
                                  type="button"
                                  className="flex items-center gap-2 rounded px-2 py-1 transition-colors hover:bg-muted/50"
                                  onClick={header.column.getToggleSortingHandler()}
                                  onKeyDown={(e) => {
                                    if (e.key === 'Enter' || e.key === ' ') {
                                      header.column.getToggleSortingHandler()?.(
                                        e
                                      )
                                    }
                                  }}
                                >
                                  {typeof header.column.columnDef.header ===
                                  'function'
                                    ? header.column.columnDef.header({
                                        column: header.column,
                                        table,
                                        header,
                                      })
                                    : header.column.columnDef.header}
                                  {{
                                    asc: <ArrowUpIcon className="h-4 w-4" />,
                                    desc: <ArrowDownIcon className="h-4 w-4" />,
                                  }[header.column.getIsSorted() as string] ?? (
                                    <ArrowUpDownIcon className="h-4 w-4" />
                                  )}
                                </button>
                              ) : (
                                <div>
                                  {typeof header.column.columnDef.header ===
                                  'function'
                                    ? header.column.columnDef.header({
                                        column: header.column,
                                        table,
                                        header,
                                      })
                                    : header.column.columnDef.header}
                                </div>
                              )}
                            </div>
                          )}
                        </TableHead>
                      )
                    })}
                  </TableRow>
                ))}
              </TableHeader>
              <TableBody>
                {resolvedIsLoading ? (
                  // Skeleton loading rows
                  Array.from({ length: pageSize }).map((_, index) => (
                    <TableRow
                      // biome-ignore lint/suspicious/noArrayIndexKey: skeleton rows have no stable ids
                      key={`skeleton-row-${index}`}
                    >
                      {Array.from({ length: columns.length }).map(
                        (_, cellIndex) => (
                          <TableCell
                            // biome-ignore lint/suspicious/noArrayIndexKey: skeleton cells have no stable ids
                            key={`skeleton-cell-${index}-${cellIndex}`}
                          >
                            <Skeleton className="h-4 w-full" />
                          </TableCell>
                        )
                      )}
                    </TableRow>
                  ))
                ) : table.getRowModel().rows?.length ? (
                  table.getRowModel().rows.map((row) => {
                    const rowClassName = cn(
                      stickyLastColumn && 'group/dtrow',
                      getRowClassName?.(row)
                    )
                    // A row with sub-rows is the GROUP itself — render it as one cell
                    // spanning every column (the "band") instead of per-column cells, and
                    // never as a `renderExpandedContent` panel: its disclosure reveals real
                    // sub-rows (already flattened into this same row model by TanStack when
                    // expanded), not a detail dump.
                    if (row.subRows.length > 0 && renderGroupRow) {
                      return (
                        <TableRow
                          key={row.id}
                          data-state={row.getIsSelected() && 'selected'}
                          className={rowClassName}
                        >
                          <TableCell colSpan={row.getVisibleCells().length}>
                            {renderGroupRow(row)}
                          </TableCell>
                        </TableRow>
                      )
                    }
                    return (
                      <React.Fragment key={row.id}>
                        <TableRow
                          data-state={row.getIsSelected() && 'selected'}
                          className={rowClassName}
                        >
                          {row
                            .getVisibleCells()
                            .map((cell, cellIndex, cells) => (
                              <TableCell
                                key={cell.id}
                                className={
                                  cellIndex === cells.length - 1
                                    ? stickyCellClass
                                    : undefined
                                }
                              >
                                {
                                  (typeof cell.column.columnDef.cell ===
                                  'function'
                                    ? flexRender(
                                        cell.column.columnDef.cell,
                                        cell.getContext()
                                      )
                                    : cell.getValue()) as React.ReactNode
                                }
                              </TableCell>
                            ))}
                        </TableRow>
                        {!getSubRows &&
                          row.getIsExpanded() &&
                          row.subRows.length === 0 && (
                            <TableRow>
                              <TableCell colSpan={row.getVisibleCells().length}>
                                <div className="bg-muted/50 p-4">
                                  {renderExpandedContent ? (
                                    renderExpandedContent({
                                      original: row.original,
                                      getValue: (key: string) =>
                                        row.getValue(key),
                                    })
                                  ) : (
                                    <pre className="text-sm">
                                      {JSON.stringify(row.original, null, 2)}
                                    </pre>
                                  )}
                                </div>
                              </TableCell>
                            </TableRow>
                          )}
                      </React.Fragment>
                    )
                  })
                ) : (
                  <TableRow>
                    <TableCell
                      colSpan={columns.length}
                      className="h-24 text-center"
                    >
                      {resolvedNoDataMessage}
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
          {enablePagination && (
            <DataTablePagination<TData>
              table={table}
              pageCount={pageCount}
              totalCount={totalCount}
              pageSizeOptions={pageSizeOptions}
            />
          )}
        </>
      )}
    </div>
  )
}

export type { DataTablePaginationProps } from './data-table-pagination'
export { DataTablePagination } from './data-table-pagination'
