'use client'

import { XIcon } from 'lucide-react'
import * as React from 'react'
import { toast } from 'sonner'
import i18n from '@/core/i18n'
import { Button } from './button'

type ConfirmOptions = {
  /** Title text shown at the top */
  title?: React.ReactNode
  /** Optional description content under the title */
  description?: React.ReactNode
  /** Confirm button label */
  confirmText?: React.ReactNode
  /** Cancel button label */
  cancelText?: React.ReactNode
  /** Variant style for confirm button */
  confirmVariant?: 'default' | 'destructive' | 'secondary' | 'outline'
  /** Auto-close timeout in ms (0 to disable). Auto-close resolves as "cancelled". */
  autoCloseMs?: number
}

let seq = 0

/**
 * Opens a Sonner toast with inline confirm/cancel actions and resolves a promise with
 * the result.
 *
 * `duration: Infinity` is load-bearing. Without it the toast inherits the global
 * `toastOptions.duration` of 4000ms from the Toaster, and sonner auto-dismisses the
 * toast without running either click handler — so the promise never settled and
 * `await confirm(...)` hung forever. Every destructive action in the app went through
 * here, so deletes silently no-opped after four seconds and looked *declined* rather
 * than broken, which is the worst way for it to fail: users retry, nothing happens,
 * and they conclude the data is stuck.
 *
 * The `resolveOnce` guard matters for the same reason: whichever path closes the
 * dialog first — button, Escape, dismiss button, unmount — must settle the promise,
 * and settling twice must be harmless.
 */
export function confirm(options: ConfirmOptions = {}): Promise<boolean> {
  const {
    title = i18n.t('common.confirm'),
    description,
    confirmText = i18n.t('common.confirmAction'),
    cancelText = i18n.t('common.cancel'),
    confirmVariant = 'default',
    autoCloseMs = 0,
  } = options

  seq += 1
  const domId = `confirm-${seq}`

  return new Promise<boolean>((resolve) => {
    let settled = false
    const resolveOnce = (value: boolean) => {
      if (settled) return
      settled = true
      resolve(value)
    }

    const id = toast.custom(
      (t) => (
        <ConfirmToast
          domId={domId}
          title={title}
          description={description}
          confirmText={confirmText}
          cancelText={cancelText}
          confirmVariant={confirmVariant}
          onResolve={(value) => {
            resolveOnce(value)
            toast.dismiss(t)
          }}
        />
      ),
      {
        id: domId,
        position: 'top-center',
        // Never time out — see the note above.
        duration: Number.POSITIVE_INFINITY,
        // Fires for any dismissal path sonner knows about, including a programmatic
        // `toast.dismiss()` from elsewhere. Treated as "cancelled", never as consent.
        onDismiss: () => resolveOnce(false),
        onAutoClose: () => resolveOnce(false),
      }
    )

    if (autoCloseMs > 0) {
      window.setTimeout(() => {
        resolveOnce(false)
        toast.dismiss(id)
      }, autoCloseMs)
    }
  })
}

function ConfirmToast({
  domId,
  title,
  description,
  confirmText,
  cancelText,
  confirmVariant,
  onResolve,
}: {
  domId: string
  title: React.ReactNode
  description: React.ReactNode
  confirmText: React.ReactNode
  cancelText: React.ReactNode
  confirmVariant: 'default' | 'destructive' | 'secondary' | 'outline'
  onResolve: (value: boolean) => void
}) {
  const confirmRef = React.useRef<HTMLButtonElement>(null)

  // Move focus onto the dialog so a keyboard user is not left stranded on whatever
  // they were on before, and so Escape below reaches us.
  React.useEffect(() => {
    confirmRef.current?.focus()
  }, [])

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.stopPropagation()
      onResolve(false)
    }
  }

  return (
    // Not `aria-modal` — the rest of the page is not inert, so claiming modality
    // would be a lie to screen readers. `alertdialog` still announces it and moves
    // the reading cursor here.
    <div
      role="alertdialog"
      aria-labelledby={`${domId}-title`}
      aria-describedby={description ? `${domId}-desc` : undefined}
      onKeyDown={onKeyDown}
      className="group/toast w-[min(92vw,420px)] rounded-md border bg-popover p-3 text-popover-foreground shadow-md"
    >
      <div className="flex items-start gap-3">
        <div className="flex-1 space-y-1">
          {title ? (
            <div id={`${domId}-title`} className="font-medium text-sm">
              {title}
            </div>
          ) : null}
          {description ? (
            <div id={`${domId}-desc`} className="text-muted-foreground text-sm">
              {description}
            </div>
          ) : null}
          <div className="mt-2 flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => onResolve(false)}
            >
              {cancelText}
            </Button>
            <Button
              ref={confirmRef}
              variant={confirmVariant}
              size="sm"
              onClick={() => onResolve(true)}
            >
              {confirmText}
            </Button>
          </div>
        </div>
        <Button
          variant="ghost"
          size="icon"
          onClick={() => onResolve(false)}
          aria-label={i18n.t('common.dismiss')}
        >
          <XIcon className="size-4" />
        </Button>
      </div>
    </div>
  )
}

export { toast }
