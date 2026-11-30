import * as React from 'react'

import type { ImportResult, ImportResultItem } from './types'

/**
 * Commit an import in slices, with real progress and no all-or-nothing failure.
 *
 * A single-request import of a large file is minutes of dead air behind a gateway timeout, and
 * if it dies the operator has no idea which rows landed. Slicing turns that into: visible progress,
 * a partial result that is honest about what committed, and a run that survives one bad response.
 *
 * The endpoint stays stateless — a chunk is just a smaller request carrying its `row_offset`, so
 * every row number still points at the operator's true line in their own spreadsheet.
 */

export type ChunkedCommitStatus = 'idle' | 'running' | 'done' | 'cancelled'

export interface ChunkedCommitState {
  status: ChunkedCommitStatus
  /** Rows attempted so far, for `"Importing {{done}} of {{total}}…"`. */
  done: number
  total: number
  items: ImportResultItem[]
  created: number
  updated: number
  failed: number
  /** Rows never sent because the run stopped early — a subset of `failed`. */
  notAttempted: number
}

const EMPTY: ChunkedCommitState = {
  status: 'idle',
  done: 0,
  total: 0,
  items: [],
  created: 0,
  updated: 0,
  failed: 0,
  notAttempted: 0,
}

/** The `code` on rows a stopped run never sent — translated per module or from `import.serverErrors`. */
export const NOT_ATTEMPTED_CODE = 'NOT_ATTEMPTED'

/** Rows per request. Small enough to feel responsive, large enough not to be chatty. */
export const DEFAULT_CHUNK_SIZE = 25

/** Give up after this many whole chunks fail back to back — the server is down, not just flaky. */
const CONSECUTIVE_FAILURE_LIMIT = 2

export interface UseChunkedCommitOptions<TRow> {
  chunkSize?: number
  commit: (rows: TRow[], rowOffset: number) => Promise<ImportResult>
}

/** Fold a slice of rows into FAILED items so a transport error still reports per-row. */
function failedChunk<TRow>(
  rows: TRow[],
  offset: number,
  message: string,
  code?: string
): ImportResultItem[] {
  return rows.map((_row, index) => ({
    row_number: offset + index + 2,
    key: null,
    status: 'FAILED' as const,
    message,
    ...(code ? { code } : {}),
  }))
}

/**
 * The rows a stopped run never sent. Still FAILED items — that is what keeps them in the
 * failed-rows download and the retry loop of every importer — but tagged so a result screen
 * can say "not attempted" instead of "failed", and count them apart.
 */
function notAttemptedChunk<TRow>(rows: TRow[], offset: number) {
  return failedChunk(
    rows,
    offset,
    'Not attempted — the import stopped before this row',
    NOT_ATTEMPTED_CODE
  )
}

function tally(
  items: ImportResultItem[]
): Omit<ChunkedCommitState, 'status' | 'total'> {
  return {
    done: items.length,
    items,
    created: items.filter((i) => i.status === 'CREATED').length,
    updated: items.filter((i) => i.status === 'UPDATED').length,
    failed: items.filter((i) => i.status === 'FAILED').length,
    notAttempted: items.filter((i) => i.code === NOT_ATTEMPTED_CODE).length,
  }
}

export function useChunkedCommit<TRow>({
  chunkSize = DEFAULT_CHUNK_SIZE,
  commit,
}: UseChunkedCommitOptions<TRow>) {
  const [state, setState] = React.useState<ChunkedCommitState>(EMPTY)
  const cancelled = React.useRef(false)
  // Kept in a ref so `start` never has to be re-created when the caller re-renders mid-run.
  const commitRef = React.useRef(commit)
  commitRef.current = commit

  const reset = React.useCallback(() => {
    cancelled.current = false
    setState(EMPTY)
  }, [])

  const cancel = React.useCallback(() => {
    cancelled.current = true
  }, [])

  const start = React.useCallback(
    async (rows: TRow[]): Promise<ImportResult> => {
      cancelled.current = false
      const total = rows.length
      setState({ ...EMPTY, status: 'running', total })

      const items: ImportResultItem[] = []
      let consecutiveFailures = 0
      let stoppedEarly = false

      for (let offset = 0; offset < total; offset += chunkSize) {
        // Checked BETWEEN chunks only: a request already in flight may already have written
        // rows, and pretending otherwise would report them as not imported. The rows never
        // sent are recorded rather than dropped — "Import complete" after a Stop was a lie.
        if (cancelled.current) {
          items.push(...notAttemptedChunk(rows.slice(offset), offset))
          break
        }

        const slice = rows.slice(offset, offset + chunkSize)
        try {
          const result = await commitRef.current(slice, offset)
          items.push(...result.items)
          consecutiveFailures = 0
        } catch (err) {
          // One bad response must not lose the remaining rows — record the slice as failed and
          // keep going. The operator can re-import just those from the result screen.
          const message = err instanceof Error ? err.message : String(err)
          items.push(...failedChunk(slice, offset, message))
          consecutiveFailures += 1
          if (consecutiveFailures >= CONSECUTIVE_FAILURE_LIMIT) {
            stoppedEarly = true
            const remaining = rows.slice(offset + chunkSize)
            if (remaining.length) {
              items.push(...notAttemptedChunk(remaining, offset + chunkSize))
            }
            break
          }
        }
        setState({ status: 'running', total, ...tally(items) })
      }

      const wasCancelled = cancelled.current && !stoppedEarly
      const finalState: ChunkedCommitState = {
        status: wasCancelled ? 'cancelled' : 'done',
        total,
        ...tally(items),
      }
      setState(finalState)
      const stopped = wasCancelled
        ? ('cancelled' as const)
        : stoppedEarly
          ? ('errors' as const)
          : undefined
      return {
        created_count: finalState.created,
        updated_count: finalState.updated,
        failed_count: finalState.failed,
        total: finalState.items.length,
        items: finalState.items,
        ...(stopped
          ? { stopped, not_attempted_count: finalState.notAttempted }
          : {}),
      }
    },
    [chunkSize]
  )

  return { state, start, cancel, reset }
}
