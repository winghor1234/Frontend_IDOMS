import * as React from 'react'

import type { RowSnapshot } from './staleness'

/**
 * Everything the grid knows about one row that is NOT in the form: the server's verdict for it, and
 * the snapshot of its resolvable cells taken when that verdict was computed.
 */
export interface RowMeta<TServerRow> {
  server: TServerRow | undefined
  snapshot: RowSnapshot
}

export interface RowMetaState<TServerRow> {
  meta: RowMeta<TServerRow>[]
  /** Drop the entry for a removed row, keeping the array aligned with the form's rows. */
  removeAt: (index: number) => void
  /** A row the operator added by hand: no server verdict, snapshotted as it is now. */
  append: (snapshot: RowSnapshot) => void
}

/**
 * Per-row server metadata, held ALONGSIDE the rows rather than in a `Map` keyed by index.
 *
 * A review grid that can add and remove rows cannot key this by position: remove row 2 and every
 * verdict below it is suddenly attached to the wrong row — silently, and in the direction that
 * shows a stale rejection on a row nobody has touched. Keeping one entry per row and splicing it in
 * step with the field array makes the two impossible to desynchronise.
 *
 * Seeded ONCE. The caller remounts the grid (via `key`) when a genuinely new set of rows arrives,
 * which is also what discards the operator's edits — re-seeding through an effect instead would
 * wipe them on any incidental re-render of the parent.
 */
export function useRowMeta<TServerRow>(
  seed: () => RowMeta<TServerRow>[]
): RowMetaState<TServerRow> {
  const [meta, setMeta] = React.useState<RowMeta<TServerRow>[]>(seed)

  const removeAt = React.useCallback((index: number) => {
    setMeta((current) => current.filter((_entry, at) => at !== index))
  }, [])

  const append = React.useCallback((snapshot: RowSnapshot) => {
    setMeta((current) => [...current, { server: undefined, snapshot }])
  }, [])

  return { meta, removeAt, append }
}
