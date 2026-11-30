/**
 * Where one sheet's bulk row load has got to, as the export page renders it.
 *
 * The counts on an export page have to be honest — "128 of 402" is the whole point of it — and the
 * filtering is client-side, so the rows must be local before anything can be counted. That makes
 * a bulk load unavoidable; what it does NOT have to be is invisible, hence the progress.
 */

export type SheetLoadStatus = 'idle' | 'loading' | 'ready' | 'error'

export interface SheetLoadState {
  rows: readonly unknown[]
  /** Server-reported total, before any filtering. */
  total: number
  /** Rows fetched so far — equals `total` once ready. */
  loaded: number
  /** The row cap bit; the sheet holds a prefix, not the whole entity. */
  truncated: boolean
  status: SheetLoadStatus
}
