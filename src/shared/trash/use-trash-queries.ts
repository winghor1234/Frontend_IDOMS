import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import * as React from 'react'

import { invalidateEntitlements } from '@/shared/entitlements/invalidate-entitlements'
import { trashApi } from './client'
import { getTrashResource } from './trash-registry'
import type {
  TrashListParams,
  TrashPurgeResult,
  TrashResource,
  TrashRestoreResult,
  TrashRow,
  TrashSummary,
} from './types'

/**
 * `['trash']` is the whole namespace — one kernel, one prefix. A mutation invalidates this to
 * refresh both the per-module page and the Trash Center's counts, then separately invalidates
 * the OWNING module's key so the row reappears in its live list.
 */
export const trashKeys = {
  all: ['trash'] as const,
  summary: () => [...trashKeys.all, 'summary'] as const,
  lists: () => [...trashKeys.all, 'list'] as const,
  list: (params: TrashListParams) => [...trashKeys.lists(), params] as const,
}

const EMPTY_SUMMARY: TrashSummary = { items: [], total: 0, retention_days: 30 }

/**
 * Per-resource counts for the Trash Center rail and the count badges on list pages.
 *
 * Server-filtered to what the caller may actually see, so a rendered tab can never 403 on
 * click. Kept fresh for a minute: this is decoration on other people's pages, and refetching
 * fourteen counts on every window focus would be noise.
 */
export function useTrashSummaryQuery(options?: { enabled?: boolean }) {
  const query = useQuery({
    queryKey: trashKeys.summary(),
    queryFn: () => trashApi.summary(),
    staleTime: 60_000,
    enabled: options?.enabled ?? true,
  })

  const summary =
    (query.data?.data as TrashSummary | undefined) ?? EMPTY_SUMMARY
  return { ...query, summary }
}

/** Count for ONE resource, straight off the cached summary. Zero when absent. */
export function useTrashCount(resource: TrashResource): number {
  const { summary } = useTrashSummaryQuery()
  return React.useMemo(
    () => summary.items.find((i) => i.resource === resource)?.count ?? 0,
    [summary, resource]
  )
}

export function useTrashListQuery(params: TrashListParams) {
  const query = useQuery({
    queryKey: trashKeys.list(params),
    queryFn: () => trashApi.list(params),
  })

  return {
    ...query,
    rows: (query.data?.data.items ?? []) as TrashRow[],
    total: query.data?.data.pagination.total ?? 0,
  }
}

/**
 * Invalidate the trash namespace AND the owning module's cache.
 *
 * Both halves matter and they fail differently: skip the trash key and the row stays listed
 * after being restored; skip the module key and the row is gone from Trash but missing from
 * the list it was restored into, which reads as data loss.
 */
function useTrashInvalidator() {
  const qc = useQueryClient()
  return React.useCallback(
    (resource: TrashResource) => {
      void qc.invalidateQueries({ queryKey: trashKeys.all })
      const config = getTrashResource(resource)
      if (config) void qc.invalidateQueries({ queryKey: config.queryKey })
      // A restore re-spends the seat the delete freed, and a purge frees it for good — both
      // move the usage numbers.
      invalidateEntitlements(qc)
    },
    [qc]
  )
}

/**
 * Restore. The single mutation every restore surface — the trash table's row action, its bulk
 * bar, and the Undo button on a delete toast — goes through.
 */
export function useTrashRestore() {
  const invalidate = useTrashInvalidator()
  return useMutation<
    TrashRestoreResult,
    Error,
    { resource: TrashResource; ids: string[] }
  >({
    mutationFn: async ({ resource, ids }) => {
      const res = await trashApi.restore(resource, ids)
      return res.data as TrashRestoreResult
    },
    onSuccess: (_result, { resource }) => invalidate(resource),
  })
}

export function useTrashPurge() {
  const invalidate = useTrashInvalidator()
  return useMutation<
    TrashPurgeResult,
    Error,
    { resource: TrashResource; ids: string[] }
  >({
    mutationFn: ({ resource, ids }) =>
      trashApi.purge(resource, ids).then((r) => r.data as TrashPurgeResult),
    // The dialog reports both success and failure in place, next to the confirm button the
    // user is looking at — a global toast on top of that is duplicate noise.
    meta: { suppressErrorToast: true },
    onSuccess: (_result, { resource }) => invalidate(resource),
  })
}
