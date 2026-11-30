import { type ShouldBlockFn, useBlocker } from '@tanstack/react-router'
import { useEffect, useRef } from 'react'
import { useTranslation } from 'react-i18next'

import {
  type LeaveGuardHandle,
  type LeaveGuardTone,
  useLeaveGuardPrompt,
} from '@/shared/components/feedback/leave-guard-provider'

import { useStableCallback } from './use-stable-callback'

type Args = {
  /** Block navigation while this is true. */
  when: boolean
  /** Falls back to `wizard.leaveGuard.title` — the generic "Leave without saving?" copy. */
  title?: string
  /** Falls back to `wizard.leaveGuard.description`. */
  description?: string
  /** Falls back to `wizard.leaveGuard.confirm`. */
  confirmLabel?: string
  /** Red "discarding work" vs. amber "a run continues in the background". Default `destructive`. */
  tone?: LeaveGuardTone
  /**
   * Skip the prompt for a navigation this predicate matches — e.g. moving between tabs of
   * the same tabbed page, where nothing is actually being left. Still blocks
   * `beforeunload` (a predicate has no say over a tab close/reload).
   */
  ignore?: ShouldBlockFn
}

/**
 * Stop unsaved work being thrown away by a stray click.
 *
 * Two exits to cover, and they need different mechanisms:
 *   - an in-app route change — TanStack Router's `useBlocker`, whose `shouldBlockFn` this awaits
 *     while the app's own `LeaveGuardDialog` (mounted once, above the router — see
 *     `LeaveGuardProvider`) is on screen;
 *   - a tab close or reload — the browser's own `beforeunload`, which `enableBeforeUnload` wires
 *     up and which cannot show any custom UI at all, styled or not. That path is untouched here.
 *
 * Older revisions of this hook used `window.confirm` for the in-app path too, reasoning that
 * the router's blocker "resolves synchronously" — that was never true: `shouldBlockFn` is
 * `await`ed by both the push/replace and the popstate paths in `@tanstack/history`, which is
 * exactly what lets a real dialog gate the navigation the same way `window.confirm` did.
 *
 * A second guard firing on the same navigation (e.g. a dirty form whose translations panel is
 * also dirty) is not coalesced into one dialog — see `LeaveGuardProvider` for that policy.
 */
export function useLeaveGuard({
  when,
  title,
  description,
  confirmLabel,
  tone = 'destructive',
  ignore,
}: Args): void {
  const { t } = useTranslation()
  const prompt = useLeaveGuardPrompt()
  const pending = useRef<LeaveGuardHandle | null>(null)

  const shouldBlockFn = useStableCallback(
    async (args: Parameters<ShouldBlockFn>[0]): Promise<boolean> => {
      if (ignore?.(args)) return false
      const handle = prompt({
        tone,
        title: title ?? t('wizard.leaveGuard.title'),
        description: description ?? t('wizard.leaveGuard.description'),
        confirmLabel: confirmLabel ?? t('wizard.leaveGuard.confirm'),
        cancelLabel: t('common.cancel'),
      })
      pending.current = handle
      try {
        const left = await handle.promise
        // Returning true BLOCKS, so this is inverted: choosing to leave means do not block.
        return !left
      } finally {
        pending.current = null
      }
    }
  )

  // The guard unmounted mid-prompt — e.g. an unrelated redirect fired first — so settle as
  // "stay" rather than leave the promise (and the dialog) dangling.
  useEffect(() => () => pending.current?.dismiss(), [])

  useBlocker({ disabled: !when, enableBeforeUnload: when, shouldBlockFn })
}
