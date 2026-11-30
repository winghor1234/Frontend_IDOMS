import { useQueryClient } from '@tanstack/react-query'
import * as React from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'

import { useCan } from '@/core/permissions/permission-hooks'
import type { BulkResult } from '@/shared/api/run-bulk'
import { trashApi } from './client'
import {
  createSoftDeleteRunner,
  useTrashInvalidate,
  useUndoHotkey,
} from './soft-delete-runner'
import type { TrashResource, TrashRestoreResult } from './types'
import { useResourceName } from './use-resource-name'

/**
 * Delete with an undo window.
 *
 * A hook rather than the plain function it replaces, for two reasons that both showed as bugs:
 * the old helper hard-coded English ("Currency deleted", "Undo") in an app that ships seven
 * locales, and it lower-cased the resource noun for its error copy, which mangles every
 * language that has no case. Being a hook also gives it the query client, so the row can leave
 * the screen instantly instead of after a refetch round-trip.
 *
 * The optimistic edit splices the row out of every cached list page AND decrements
 * `pagination.total`. Dropping only the row leaves "Showing 20 of 41" above nineteen rows,
 * which reads as a loading bug.
 */

export interface SoftDeleteWithUndoOptions<TItem extends { id: string }> {
  /** Trash resource key — what Undo restores through. */
  resource: TrashResource
  /** The module's `<x>Keys.lists()` — the exact prefix its list queries are cached under. */
  listsKey: readonly unknown[]
  /** Translated singular noun for the toast: "currency", "ສະກຸນເງິນ". */
  resourceLabel: string
  deleteFn: (id: string) => Promise<unknown>
  /**
   * Optional. Defaults to the Trash kernel's restore, which every soft-deletable resource
   * supports — only pass this to use a module's own restore endpoint instead.
   */
  restoreFn?: (id: string) => Promise<unknown>
  /** Milliseconds the Undo action stays offered. */
  undoMs?: number
  /** Optional predicate for the optimistic splice; defaults to matching on `id`. */
  matches?: (item: TItem, id: string) => boolean
}

interface CachedList<TItem> {
  data: { items: TItem[]; pagination: { total: number } }
}

const DEFAULT_UNDO_MS = 8000

export function useSoftDeleteWithUndo<TItem extends { id: string }>(
  options: SoftDeleteWithUndoOptions<TItem>
) {
  const { resource, listsKey, resourceLabel, deleteFn, restoreFn, matches } =
    options
  const undoMs = options.undoMs ?? DEFAULT_UNDO_MS
  const { t } = useTranslation()
  const qc = useQueryClient()

  // Undo restores through the Trash kernel, which requires `modules.restore`. A role that may
  // delete but not restore would get a 403 from the one button offering to save them — so the
  // offer is withheld rather than made and broken.
  const canRestore = useCan('modules.restore')

  /**
   * `sonner` keys toasts by id, so reusing one per resource collapses a burst of deletes into a
   * single toast instead of stacking five. The Undo action always refers to the LAST delete,
   * which is what "undo" means to someone pressing it — anything else would need a queue the
   * user has no way to see.
   */
  const toastId = React.useMemo(
    () => `soft-delete:${listsKey.join(':')}`,
    [listsKey]
  )
  const lastUndo = React.useRef<(() => Promise<void>) | null>(null)

  /** Remove the row from every cached page and keep the total honest. Returns a rollback. */
  const spliceFromCache = React.useCallback(
    (id: string) => {
      const snapshot = qc.getQueriesData<CachedList<TItem>>({
        queryKey: listsKey,
      })
      qc.setQueriesData<CachedList<TItem>>({ queryKey: listsKey }, (old) => {
        if (!old) return old
        const hit = matches
          ? old.data.items.some((i) => matches(i, id))
          : old.data.items.some((i) => i.id === id)
        if (!hit) return old
        return {
          ...old,
          data: {
            ...old.data,
            items: old.data.items.filter((i) =>
              matches ? !matches(i, id) : i.id !== id
            ),
            pagination: {
              ...old.data.pagination,
              total: Math.max(0, old.data.pagination.total - 1),
            },
          },
        }
      })
      return () => {
        for (const [key, value] of snapshot) qc.setQueryData(key, value)
      }
    },
    [qc, listsKey, matches]
  )

  const invalidate = useTrashInvalidate(resource, listsKey)

  const runner = React.useMemo(
    () => createSoftDeleteRunner({ t, canRestore, lastUndo }),
    [t, canRestore]
  )
  useUndoHotkey(lastUndo, toastId, runner.undo)

  const softDelete = React.useCallback(
    (id: string, recordName: string) =>
      runner.run({
        resource,
        id,
        recordName,
        resourceLabel,
        deleteFn,
        restoreFn,
        toastId,
        undoMs,
        splice: spliceFromCache,
        invalidate,
      }),
    [
      runner,
      resource,
      resourceLabel,
      deleteFn,
      restoreFn,
      toastId,
      undoMs,
      spliceFromCache,
      invalidate,
    ]
  )

  return { softDelete, undo: runner.undo }
}

/** Bulk undo stays offered longer than single undo — a 20-row mistake takes longer to notice. */
const BULK_UNDO_MS = 12_000

/**
 * The bulk sibling: ONE toast for the whole selection, with a working Undo.
 *
 * Two things it fixes. A list that fired a toast per item buried the screen under twenty-one
 * of them when twenty rows were deleted. And the resource nouns were English literals inside
 * each module's query file (`{ one: 'role', other: 'roles' }`), which no locale could reach —
 * they come from the shared `trash.resources` map now.
 *
 * Undo restores exactly the ids that were sent. A batch endpoint reports counts rather than
 * per-id outcomes, so on a partial failure the restore is still issued for the whole selection;
 * the kernel ignores ids that are not in the trash, which makes over-asking harmless and
 * under-asking (guessing which ones landed) impossible to get wrong.
 */
export function useBulkSoftDelete(opts: {
  resource: TrashResource
  /** The module's `<x>Keys.lists()`, invalidated after the delete and again after an undo. */
  listsKey: readonly unknown[]
}) {
  const { resource, listsKey } = opts
  const { t } = useTranslation()
  const noun = useResourceName(resource)
  const canRestore = useCan('modules.restore')

  const toastId = React.useMemo(
    () => `bulk-delete:${listsKey.join(':')}`,
    [listsKey]
  )

  const invalidate = useTrashInvalidate(resource, listsKey)

  return React.useCallback(
    (res: BulkResult, ids: readonly string[]) => {
      invalidate()

      if (res.succeeded === 0) {
        toast.error(t('trash.undo.bulkFailed', { resource: noun.other }), {
          id: toastId,
        })
        return
      }

      const label = res.succeeded === 1 ? noun.one : noun.other
      const message =
        res.failed > 0
          ? t('trash.undo.bulkPartial', {
              count: res.succeeded,
              resource: label,
              failed: res.failed,
            })
          : t('trash.undo.bulkDeleted', {
              count: res.succeeded,
              resource: label,
            })

      const undo = async () => {
        try {
          // `ApiResponse.data` is a `T | { item: T }` union because some detail endpoints
          // wrap and some don't. This one doesn't; the union still has to be narrowed.
          const restoreRes = await trashApi.restore(resource, [...ids])
          const { restored } = restoreRes.data as TrashRestoreResult
          invalidate()
          toast.success(
            t('trash.undo.bulkRestored', {
              count: restored,
              resource: restored === 1 ? noun.one : noun.other,
            })
          )
        } catch (error) {
          toast.error(t('trash.restore.failed'), {
            description: error instanceof Error ? error.message : undefined,
          })
        }
      }

      const show = res.failed > 0 ? toast.warning : toast.success
      show(message, {
        id: toastId,
        duration: BULK_UNDO_MS,
        action: canRestore
          ? { label: t('trash.undo.action'), onClick: () => void undo() }
          : undefined,
      })
    },
    [invalidate, noun, resource, toastId, canRestore, t]
  )
}
