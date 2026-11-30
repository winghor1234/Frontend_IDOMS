import { useQueryClient } from '@tanstack/react-query'
import type { TFunction } from 'i18next'
import * as React from 'react'
import { toast } from 'sonner'

import { invalidateEntitlements } from '@/shared/entitlements/invalidate-entitlements'
import { trashApi } from './client'
import { getTrashResource } from './trash-registry'
import type { TrashResource } from './types'
import { trashKeys } from './use-trash-queries'

const DEFAULT_UNDO_MS = 8000

export interface SoftDeleteRunConfig {
  /** Trash resource key — what the default `restoreFn` restores through. */
  resource: TrashResource
  id: string
  /** Shown in the toast body: "Thai baht", not the resource noun. */
  recordName: string
  /** Translated singular noun for the toast copy: "currency", "ສະກຸນເງິນ". */
  resourceLabel: string
  deleteFn: (id: string) => Promise<unknown>
  /** Optional. Defaults to the Trash kernel's restore, which every soft-deletable resource
   *  supports — only pass this to use a module's own restore endpoint instead. */
  restoreFn?: (id: string) => Promise<unknown>
  /** `sonner` keys toasts by id — reusing one per surface collapses a burst of deletes into a
   *  single toast instead of stacking them, and is also what a repeat call replaces in place. */
  toastId: string
  /** Milliseconds the Undo action stays offered. */
  undoMs?: number
  /** Optimistic removal, called before `deleteFn`; returns a rollback invoked if it throws.
   *  Omit when the caller has nothing cacheable to splice — the delete still runs, the row
   *  just doesn't disappear until `invalidate` below causes a refetch. */
  splice?: (id: string) => () => void
  invalidate: () => void
}

export interface SoftDeleteRunnerDeps {
  t: TFunction
  /** Undo restores through the Trash kernel, which requires `modules.restore`. A role that may
   *  delete but not restore would get a 403 from the one button offering to save them — so the
   *  offer is withheld rather than made and broken. */
  canRestore: boolean
  /** Owned by the caller (a `React.useRef`) so `useUndoHotkey` below can share the same slot —
   *  the Cmd/Ctrl+Z binding and the toast's own Undo button must resolve to the same pending
   *  action, not two independently-tracked ones. */
  lastUndo: React.RefObject<(() => Promise<void>) | null>
}

export interface SoftDeleteRunner {
  /** Resolves `true` on a completed delete, `false` if `deleteFn` threw (already reported via
   *  the error toast) — a caller that only navigates away on success needs to tell the two
   *  apart; one that doesn't care is free to ignore the result, same as `Promise<void>`. */
  run: (config: SoftDeleteRunConfig) => Promise<boolean>
  undo: () => Promise<void>
}

/**
 * The toast / undo / restore core behind every "delete with Undo" surface in the app — both
 * the per-module list pages (`useSoftDeleteWithUndo`) and the ⌘K palette
 * (`useSearchSoftDelete`). Deliberately a plain factory, not a hook itself: `t` / `canRestore`
 * are the RESULT of `useTranslation()` / `useCan()`, and `lastUndo` is a ref the caller owns —
 * passing already-resolved values in keeps this callable from a plain Vitest test with no
 * component render, and lets two different callers layer their OWN optimistic-splice and
 * cache-invalidation strategy on top of one identical toast/undo contract.
 */
export function createSoftDeleteRunner(
  deps: SoftDeleteRunnerDeps
): SoftDeleteRunner {
  const { t, canRestore, lastUndo } = deps

  const undo = async (): Promise<void> => {
    const pending = lastUndo.current
    if (!pending) return
    lastUndo.current = null
    await pending()
  }

  const run = async (config: SoftDeleteRunConfig): Promise<boolean> => {
    const {
      resource,
      id,
      recordName,
      resourceLabel,
      deleteFn,
      toastId,
      splice,
      invalidate,
    } = config
    const undoMs = config.undoMs ?? DEFAULT_UNDO_MS
    const restoreFn =
      config.restoreFn ?? ((rid: string) => trashApi.restore(resource, [rid]))
    const rollback = splice?.(id)

    try {
      await deleteFn(id)
    } catch (error) {
      rollback?.()
      toast.error(t('trash.undo.deleteFailed', { resource: resourceLabel }), {
        id: toastId,
        description: error instanceof Error ? error.message : undefined,
      })
      return false
    }
    invalidate()

    lastUndo.current = canRestore
      ? async () => {
          try {
            await restoreFn(id)
            invalidate()
            toast.success(
              t('trash.undo.restored', {
                resource: resourceLabel,
                name: recordName,
              })
            )
          } catch (error) {
            toast.error(
              t('trash.undo.restoreFailed', { resource: resourceLabel }),
              {
                description: error instanceof Error ? error.message : undefined,
              }
            )
          }
        }
      : null

    toast(t('trash.undo.deleted', { resource: resourceLabel }), {
      id: toastId,
      description: recordName,
      duration: undoMs,
      action: canRestore
        ? { label: t('trash.undo.action'), onClick: () => void undo() }
        : undefined,
      // Once the toast is gone the row is only recoverable from Trash, so the offer to undo
      // has to expire with it — a stale `lastUndo` would make a much later Cmd+Z resurrect
      // something the user has forgotten about.
      onAutoClose: () => {
        lastUndo.current = null
      },
      onDismiss: () => {
        lastUndo.current = null
      },
    })
    return true
  }

  return { run, undo }
}

/**
 * Cmd/Ctrl+Z while the toast is live. Bound to the document rather than any one element so it
 * works wherever focus landed after the row disappeared, and skipped while the user is typing
 * so it never steals undo from a search box or a form field — critical for the palette, whose
 * own cmdk `<input>` otherwise holds focus at exactly this moment.
 */
export function useUndoHotkey(
  lastUndo: React.RefObject<(() => Promise<void>) | null>,
  toastId: string,
  undo: () => Promise<void>
): void {
  React.useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key !== 'z' || !(e.metaKey || e.ctrlKey) || e.shiftKey) return
      if (!lastUndo.current) return
      const el = e.target as HTMLElement | null
      if (
        el &&
        (el.tagName === 'INPUT' ||
          el.tagName === 'TEXTAREA' ||
          el.isContentEditable)
      ) {
        return
      }
      e.preventDefault()
      toast.dismiss(toastId)
      void undo()
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [lastUndo, toastId, undo])
}

/**
 * Three prefixes, and the third is the one that is easy to miss: `listsKey` is only the
 * module's LIST queries, so an undo would otherwise leave the stat cards and pickers showing
 * the deleted count. The resource's registered `queryKey` (from `trash-registry.ts`) is the
 * module's `all` prefix, so it covers list, stats and lookups in one, and it is the module's
 * OWN factory rather than a literal retyped here. Shared by `useSoftDeleteWithUndo` and
 * `useBulkSoftDelete` — both invalidated exactly this set before this was pulled out.
 */
export function useTrashInvalidate(
  resource: TrashResource,
  listsKey: readonly unknown[]
): () => void {
  const qc = useQueryClient()
  return React.useCallback(() => {
    void qc.invalidateQueries({ queryKey: listsKey })
    void qc.invalidateQueries({ queryKey: trashKeys.all })
    const config = getTrashResource(resource)
    if (config) void qc.invalidateQueries({ queryKey: config.queryKey })
    // Some of these resources are metered (branches). Deleting one frees a seat and undoing
    // that spends it again, so the usage numbers have to move with the row.
    invalidateEntitlements(qc)
  }, [qc, listsKey, resource])
}
