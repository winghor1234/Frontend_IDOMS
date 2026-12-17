import { Loader2 } from 'lucide-react'
import { useTranslation } from 'react-i18next'

import { Button } from '@/shared/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/shared/components/ui/dialog'

/** A yes / no question before a write ("ປິດງວດ?", "ສົ່ງຄຳຮ້ອງ?"). */
export function ConfirmDialog({
  open,
  title,
  text,
  confirm,
  danger,
  busy,
  confirmDisabled = false,
  onCancel,
  onConfirm,
  children,
}: {
  open: boolean
  title: string
  text: string
  confirm: string
  danger?: boolean
  busy: boolean
  /** Holds the confirm button back, e.g. until an acknowledgement is ticked. */
  confirmDisabled?: boolean
  onCancel: () => void
  onConfirm: () => void
  /** Extra content under the text, e.g. a summary of what is affected. */
  children?: React.ReactNode
}) {
  const { t } = useTranslation()
  return (
    <Dialog open={open} onOpenChange={(o) => !o && !busy && onCancel()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{text}</DialogDescription>
        </DialogHeader>
        {children}
        <DialogFooter>
          <Button variant="outline" disabled={busy} onClick={onCancel}>
            {t('modules.common.cancel')}
          </Button>
          <Button
            variant={danger ? 'destructive' : 'default'}
            disabled={busy || confirmDisabled}
            onClick={onConfirm}
          >
            {busy && <Loader2 className="mr-2 size-4 animate-spin" />}
            {confirm}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
