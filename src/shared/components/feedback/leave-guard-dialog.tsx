import { AlertTriangle } from 'lucide-react'

import { cn } from '@/core/utils/cn'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/shared/components/ui/alert-dialog'
import { buttonVariants } from '@/shared/components/ui/button'

export type LeaveGuardTone = 'destructive' | 'warning'

const TONE: Record<LeaveGuardTone, { tile: string; action?: string }> = {
  // Discarding unsaved work outright — matches the app's other destructive confirmations.
  destructive: {
    tile: 'bg-destructive/10 text-destructive',
    action: buttonVariants({ variant: 'destructive' }),
  },
  // A run keeps going in the background — not destructive by itself, just worth a pause.
  warning: {
    tile: 'bg-warning/15 text-warning',
    action: undefined,
  },
}

export type LeaveGuardDialogProps = {
  open: boolean
  tone: LeaveGuardTone
  title: string
  description: string
  confirmLabel: string
  cancelLabel: string
  onConfirm: () => void
  onCancel: () => void
}

/**
 * The in-app replacement for `window.confirm` when navigation would throw away unsaved work.
 *
 * Deliberately copy-pure — no `useTranslation` here. The hook that drives this resolves every
 * string (including per-flow overrides like the mid-import "still running" wording), so this
 * component only has to render whatever it's handed and stay identical for every guard in the app.
 *
 * `onOpenChange` is the ONLY path to `onCancel` — Escape and the Cancel button both flow through
 * it. `AlertDialogAction`'s own click already calls `onOpenChange(false)` after its handler, so
 * wiring `onCancel` a second time (e.g. an `onClick` on `AlertDialogCancel`) would double-resolve
 * the promise on the other side of `onConfirm`/`onCancel`.
 */
export function LeaveGuardDialog({
  open,
  tone,
  title,
  description,
  confirmLabel,
  cancelLabel,
  onConfirm,
  onCancel,
}: LeaveGuardDialogProps) {
  return (
    <AlertDialog
      open={open}
      onOpenChange={(next) => {
        if (!next) onCancel()
      }}
    >
      <AlertDialogContent className="sm:max-w-md">
        <AlertDialogHeader>
          <span
            aria-hidden="true"
            className={cn(
              'mx-auto mb-1 flex size-11 shrink-0 items-center justify-center rounded-full sm:mx-0',
              TONE[tone].tile
            )}
          >
            <AlertTriangle className="size-5" />
          </span>
          <AlertDialogTitle className="text-balance">{title}</AlertDialogTitle>
          <AlertDialogDescription className="text-pretty">
            {description}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>{cancelLabel}</AlertDialogCancel>
          {/* `preventDefault` stops Radix's own post-click `onOpenChange(false)` — `onConfirm`
              itself decides whether/when the dialog goes away (it unmounts with the page once
              navigation proceeds), so the exit animation never gets a chance to race the route
              change. */}
          <AlertDialogAction
            className={TONE[tone].action}
            onClick={(e) => {
              e.preventDefault()
              onConfirm()
            }}
          >
            {confirmLabel}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
