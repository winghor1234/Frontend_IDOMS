import * as React from 'react'
import { type UseFormReturn, useWatch } from 'react-hook-form'
import { useTranslation } from 'react-i18next'

import {
  partitionRowIssues,
  type ReviewIssue,
  type RowIssuePartition,
  useIssueLookup,
  useNextIssue,
  useRowExpansion,
  useRowFilter,
  useRowMeta,
} from '@/shared/import/review'

import type { UserImportPreviewRow } from '../../api/use-import-users'
import {
  resolveIssues,
  resolveServerMessage,
  snapshotOf,
  USER_INLINE_FIELDS,
} from '../../import/issues'
import { blankRow, type ImportRowValues } from '../../import/rows'
import {
  buildVerdicts,
  countSeatBlocked,
  countUpdates,
  countValid,
} from '../../import/verdicts'

export interface ReviewGridForm {
  rows: ImportRowValues[]
}

export interface UserRowIssues extends RowIssuePartition<ReviewIssue> {
  /** Absolute RHF path the server's rejection was placed at, or `null` if it kept its banner. */
  serverInline: string | null
}

/** What the grid needs from React Hook Form's field array, so this hook can keep the two in step. */
export interface RowArrayOps {
  append: (row: ImportRowValues) => void
  remove: (index: number) => void
}

/**
 * Derived state for the user review grid: verdicts, chip counts, the filtered view, expansion.
 *
 * `verdicts` is a `useMemo` over the watched rows and NEVER state, which is what keeps the three
 * sources it folds together (local validation, whole-file duplicates, the server preview) from
 * drifting apart as the operator edits.
 *
 * Adding and removing rows is owned here rather than by the component, because a removal has to
 * move THREE things at once — the field array, the per-row server metadata, and the expansion set.
 * Any one of them left behind attaches a verdict, or an open state, to the wrong row.
 */
export function useUserReviewGrid(
  form: UseFormReturn<ReviewGridForm>,
  initialRows: ImportRowValues[],
  preview: Map<number, UserImportPreviewRow>,
  array: RowArrayOps
) {
  const { t } = useTranslation()

  // Seeded once; the page remounts this grid when a genuinely new set of rows arrives.
  const rowMeta = useRowMeta<UserImportPreviewRow>(() =>
    initialRows.map((row, index) => ({
      server: preview.get(index),
      snapshot: snapshotOf(row),
    }))
  )

  const watched = useWatch({ control: form.control, name: 'rows' }) as
    | ImportRowValues[]
    | undefined
  const rows = React.useMemo(
    () => watched ?? initialRows,
    [watched, initialRows]
  )

  const verdicts = React.useMemo(
    () => buildVerdicts(rows, rowMeta.meta),
    [rows, rowMeta.meta]
  )

  const { expanded, toggle, expand, removeAt } = useRowExpansion()

  const appendRow = React.useCallback(() => {
    const row = blankRow()
    array.append(row)
    rowMeta.append(snapshotOf(row))
  }, [array, rowMeta])

  const removeRow = React.useCallback(
    (index: number) => {
      array.remove(index)
      rowMeta.removeAt(index)
      removeAt(index)
    },
    [array, rowMeta, removeAt]
  )

  /**
   * Where each row's problems are rendered: under their own input, or in the row banner.
   *
   * Depends on `expanded` as well as `verdicts` — a collapsed row mounts no fields, so a message
   * handed to one would be a message nobody can read. Every column this module renders is always on
   * screen once the row is open, so `hidden` is never populated here.
   */
  const rowIssues = React.useMemo<UserRowIssues[]>(
    () =>
      verdicts.map((verdict, index) => {
        const visibility = { rowOpen: expanded.has(index) }
        const partition = partitionRowIssues(
          index,
          verdict.issues,
          USER_INLINE_FIELDS,
          visibility
        )

        // The server's own rejection, placed under the input it names. Suppressed while the row has
        // a local issue — the two overlap, and the local one is translated. A seat rejection names
        // no field, so it always falls through to the banner.
        const field = verdict.serverField
        const serverInline =
          field &&
          verdict.issues.length === 0 &&
          USER_INLINE_FIELDS.isMounted(field, visibility)
            ? `rows.${index}.${field}`
            : null

        return { ...partition, serverInline }
      }),
    [verdicts, expanded]
  )

  const resolveItems = React.useCallback(
    (items: ReviewIssue[]) => resolveIssues(t, items),
    [t]
  )
  const serverMessageAt = React.useCallback(
    (index: number) => {
      const verdict = verdicts[index]
      return verdict?.serverMessage ? resolveServerMessage(t, verdict) : null
    },
    [verdicts, t]
  )

  const issueLookup = useIssueLookup(rowIssues, resolveItems, serverMessageAt)

  // Email first: it is the key, and the one value an operator searches a staff sheet by.
  const searchText = React.useCallback(
    (row: ImportRowValues) => `${row.email} ${row.name}`,
    []
  )
  const { filter, setFilter, search, setSearch, counts, visible } =
    useRowFilter(rows, verdicts, searchText)

  const goToNextIssue = useNextIssue(verdicts, expand)

  const validCount = countValid(verdicts)

  /** Re-derive from the LIVE form values at submit time, not the debounced watch. */
  const partition = React.useCallback(() => {
    const current = form.getValues().rows
    const finalVerdicts = buildVerdicts(current, rowMeta.meta)
    return {
      edited: current,
      valid: current.filter((_row, index) => finalVerdicts[index]?.ok),
    }
  }, [form, rowMeta.meta])

  return {
    verdicts,
    rowIssues,
    issueLookup,
    counts,
    visible,
    filter,
    setFilter,
    search,
    setSearch,
    expanded,
    toggle,
    appendRow,
    removeRow,
    goToNextIssue,
    validCount,
    seatBlocked: countSeatBlocked(verdicts),
    updateCount: countUpdates(verdicts),
    skipped: verdicts.length - validCount,
    partition,
  }
}
