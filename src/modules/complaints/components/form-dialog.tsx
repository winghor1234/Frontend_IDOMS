import { Loader2 } from 'lucide-react'
import { useTranslation } from 'react-i18next'

import { cn } from '@/core/utils/cn'
import { Button } from '@/shared/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/shared/components/ui/dialog'

/** The dialog shell the complaint dialogs share: title, body, cancel + one action (optional). */
export function FormDialog({
  open,
  title,
  confirm,
  busy = false,
  wide,
  onCancel,
  onConfirm,
  footer,
  children,
}: {
  open: boolean
  title: string
  confirm?: string
  busy?: boolean
  wide?: boolean
  onCancel: () => void
  onConfirm?: () => void
  /** Extra footer content (e.g. a link) placed before the buttons. */
  footer?: React.ReactNode
  children: React.ReactNode
}) {
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.complaints.dialog',
  })
  return (
    <Dialog open={open} onOpenChange={(o) => !o && !busy && onCancel()}>
      <DialogContent className={cn(wide && 'sm:max-w-2xl')}>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">{children}</div>
        <DialogFooter>
          {footer}
          <Button variant="outline" disabled={busy} onClick={onCancel}>
            {onConfirm ? k('cancel') : k('close')}
          </Button>
          {onConfirm && confirm && (
            <Button disabled={busy} onClick={onConfirm}>
              {busy && <Loader2 className="mr-2 size-4 animate-spin" />}
              {confirm}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

/** The design's `.radio-card`: a pressable card in a grid. */
export function RadioCard({
  pressed,
  onClick,
  children,
}: {
  pressed: boolean
  onClick: () => void
  children: React.ReactNode
}) {
  return (
    <button
      type="button"
      aria-pressed={pressed}
      onClick={onClick}
      className={cn(
        'flex items-start gap-3 rounded-lg border p-3 text-left text-sm',
        pressed ? 'border-primary bg-primary/5' : 'hover:bg-muted/50'
      )}
    >
      {children}
    </button>
  )
}

/** Red inline error under a field. */
export function FieldError({ children }: { children: React.ReactNode }) {
  return (
    <p role="alert" className="m-0 text-(--tone-bad) text-sm">
      {children}
    </p>
  )
}
