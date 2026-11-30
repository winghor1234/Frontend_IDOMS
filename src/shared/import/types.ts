/**
 * Shared result types for the Excel import commit response, mirroring the backend
 * `_shared/excel` envelope. Consumed by {@link ExcelImportResult}, the review-grid kernel
 * (`@/shared/import/review`), and {@link useChunkedCommit} once a module's own client-side
 * validation has produced rows to submit.
 */

export type ImportCommitStatus = 'CREATED' | 'UPDATED' | 'FAILED'

export interface ImportResultItem {
  row_number: number
  key: string | null
  status: ImportCommitStatus
  message?: string
  /**
   * The column the message is about, a stable identifier for it, and its interpolation values.
   *
   * A unique constraint only fires on the write, and an image only fails to download once it is
   * fetched — client-side validation cannot catch everything. Without these the result screen is
   * the one place an operator is still shown the backend's English. All three are optional, and a
   * module that sets none renders exactly as it did before they existed.
   */
  field?: string
  code?: string
  detail?: Record<string, string | null>
}

export interface ImportResult {
  created_count: number
  updated_count: number
  failed_count: number
  total: number
  items: ImportResultItem[]
  /**
   * Client-side only, set by {@link useChunkedCommit}: the run did not reach the end of the
   * file — the operator pressed Stop, or two chunks in a row failed. The rows never sent are
   * counted in `not_attempted_count` AND folded into `items` as FAILED with
   * `code: 'NOT_ATTEMPTED'`, so the failed-rows download and the retry loop still carry them.
   * A result straight from the server has neither field.
   */
  stopped?: 'cancelled' | 'errors'
  not_attempted_count?: number
}
