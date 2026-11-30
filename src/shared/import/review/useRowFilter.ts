import * as React from 'react'

import type { ReviewCounts, ReviewFilter } from './ImportReviewToolbar'

/** The part of a verdict this hook needs. Modules carry much more. */
export interface FilterableVerdict {
  ok: boolean
  action: string
}

export interface RowFilterState<TRow> {
  filter: ReviewFilter
  setFilter: (filter: ReviewFilter) => void
  search: string
  setSearch: (search: string) => void
  counts: ReviewCounts
  /** The rows to render, with their original index — never renumbered. */
  visible: { row: TRow; index: number }[]
}

/**
 * Chips, search, and the filtered slice of a review grid.
 *
 * `counts` is deliberately the WHOLE file's, never the filtered view's: a chip that reported its own
 * filtered count would read "0 needs attention" the moment you selected it.
 *
 * `visible` carries the original index alongside each row, because everything else in the grid —
 * the RHF field path, the verdict lookup, the expansion set — is keyed on position in the file.
 * Renumbering here would silently misfile every edit.
 */
export function useRowFilter<TRow>(
  rows: TRow[],
  verdicts: FilterableVerdict[],
  searchText: (row: TRow) => string
): RowFilterState<TRow> {
  const [filter, setFilter] = React.useState<ReviewFilter>('all')
  const [search, setSearch] = React.useState('')

  const counts = React.useMemo<ReviewCounts>(
    () => ({
      all: verdicts.length,
      create: verdicts.filter((v) => v.ok && v.action === 'CREATE').length,
      update: verdicts.filter((v) => v.ok && v.action === 'UPDATE').length,
      issues: verdicts.filter((v) => !v.ok).length,
    }),
    [verdicts]
  )

  const visible = React.useMemo(() => {
    const needle = search.trim().toLowerCase()
    const matchesFilter = (ok: boolean, action: string) => {
      if (filter === 'issues') return !ok
      if (filter === 'create') return ok && action === 'CREATE'
      if (filter === 'update') return ok && action === 'UPDATE'
      return true
    }
    return rows
      .map((row, index) => ({ row, index }))
      .filter(({ row, index }) => {
        const verdict = verdicts[index]
        if (!verdict || !matchesFilter(verdict.ok, verdict.action)) return false
        if (!needle) return true
        return searchText(row).toLowerCase().includes(needle)
      })
  }, [rows, verdicts, filter, search, searchText])

  return { filter, setFilter, search, setSearch, counts, visible }
}
