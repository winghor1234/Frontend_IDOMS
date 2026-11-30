import { useQueries } from '@tanstack/react-query'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'

import type {
  ExportSheetHandle,
  ExportSheetId,
} from '@/shared/export/sheet/export-sheet'
import type {
  SheetLoadState,
  SheetLoadStatus,
} from '@/shared/export/sheet/load-state'
import { usersExportKeys } from './query-keys'
import { USERS_EXPORT_SHEETS } from './users-export-sheets'

/**
 * Loading every row of every selected sheet, with per-sheet progress.
 *
 * Each sheet is one query paging itself to exhaustion. The pages go out in parallel, but every
 * request passes through one shared limiter (`shared/export/concurrency.ts`). Deselecting a sheet
 * stops it costing anything immediately: TanStack aborts the query's signal, and that signal
 * reaches `fetch` itself rather than the gap between pages. `SheetLoadState`/`SheetLoadStatus`
 * are the contract `ExportEntitySection` (shared) renders.
 */

export type { SheetLoadState, SheetLoadStatus }

const IDLE: SheetLoadState = {
  rows: [],
  total: 0,
  loaded: 0,
  truncated: false,
  status: 'idle',
}

export interface UsersExportRowsState {
  states: ReadonlyMap<ExportSheetId, SheetLoadState>
  isLoading: boolean
  hasError: boolean
  refetch: () => void
}

export function useUsersExportRows(
  enabled: ReadonlySet<ExportSheetId>
): UsersExportRowsState {
  const [progress, setProgress] = useState<Record<string, number>>({})

  const pending = useRef<Record<string, number>>({})
  const frame = useRef<number | null>(null)

  const report = useCallback((id: ExportSheetId, loaded: number) => {
    pending.current[id] = loaded
    if (frame.current !== null) return
    frame.current = requestAnimationFrame(() => {
      frame.current = null
      const batch = pending.current
      pending.current = {}
      setProgress((prev) => ({ ...prev, ...batch }))
    })
  }, [])

  useEffect(
    () => () => {
      if (frame.current !== null) cancelAnimationFrame(frame.current)
    },
    []
  )

  const results = useQueries({
    queries: USERS_EXPORT_SHEETS.map((sheet: ExportSheetHandle) => ({
      queryKey: usersExportKeys.sheetRows(sheet.id),
      queryFn: ({ signal }: { signal: AbortSignal }) =>
        sheet.load({
          signal,
          onProgress: (loaded) => report(sheet.id, loaded),
        }),
      enabled: enabled.has(sheet.id),
      staleTime: 5 * 60_000,
      gcTime: 10 * 60_000,
      retry: 1,
    })),
  })

  const signature = USERS_EXPORT_SHEETS.map((sheet, i) => {
    const r = results[i]
    return `${enabled.has(sheet.id) ? 1 : 0}${r?.status ?? '-'}${r?.data?.rows.length ?? 0}`
  }).join('|')

  const latest = useRef({ results, enabled })
  latest.current = { results, enabled }

  // biome-ignore lint/correctness/useExhaustiveDependencies: `signature` IS the cache key — the body reads its inputs through `latest` so this list stays exact.
  return useMemo(() => {
    const { results: current, enabled: ticked } = latest.current
    const states = new Map<ExportSheetId, SheetLoadState>()
    let isLoading = false
    let hasError = false

    USERS_EXPORT_SHEETS.forEach((sheet, index) => {
      const result = current[index]
      if (!ticked.has(sheet.id) || !result) {
        states.set(sheet.id, IDLE)
        return
      }
      if (result.isError) {
        hasError = true
        states.set(sheet.id, { ...IDLE, status: 'error' })
        return
      }
      if (result.isPending) {
        isLoading = true
        states.set(sheet.id, {
          ...IDLE,
          status: 'loading',
          loaded: progress[sheet.id] ?? 0,
        })
        return
      }
      const data = result.data
      states.set(sheet.id, {
        rows: data.rows,
        total: data.total,
        loaded: data.rows.length,
        truncated: data.truncated,
        status: 'ready',
      })
    })

    return {
      states,
      isLoading,
      hasError,
      refetch: () => {
        setProgress({})
        for (const result of latest.current.results) void result.refetch()
      },
    }
  }, [signature, progress])
}
