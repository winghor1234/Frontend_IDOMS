import { Loader2 } from 'lucide-react'
import { useState } from 'react'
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
import { Label } from '@/shared/components/ui/label'
import { Textarea } from '@/shared/components/ui/textarea'
import { PillButton } from './pills'

/**
 * A confirm dialog that needs a written reason ("ດຶງກັບມາແກ້ໄຂ", "ປະຕິເສດການຊຳລະ"). `quick` = ready
 * reasons the user can tap to fill the box.
 */
export function ReasonDialog({
  open,
  title,
  text,
  label,
  confirm,
  quick,
  danger,
  busy,
  onCancel,
  onConfirm,
  children,
}: {
  open: boolean
  title: string
  text: string
  label: string
  confirm: string
  quick?: string[]
  danger?: boolean
  busy: boolean
  onCancel: () => void
  onConfirm: (reason: string) => void
  /** Extra content under the text, e.g. a summary of what is affected. */
  children?: React.ReactNode
}) {
  const { t } = useTranslation()
  const [reason, setReason] = useState('')
  const close = () => {
    setReason('')
    onCancel()
  }
  return (
    <Dialog open={open} onOpenChange={(o) => !o && !busy && close()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{text}</DialogDescription>
        </DialogHeader>
        {children}
        <div className="space-y-1.5">
          <Label htmlFor="reason-text" className="font-semibold">
            {label}
          </Label>
          {quick && (
            <div className="flex flex-wrap gap-1.5 pb-1">
              {quick.map((q) => (
                <PillButton
                  key={q}
                  pressed={reason === q}
                  onClick={() => setReason(q)}
                >
                  {q}
                </PillButton>
              ))}
            </div>
          )}
          <Textarea
            id="reason-text"
            rows={3}
            maxLength={1000}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
          />
        </div>
        <DialogFooter>
          <Button variant="outline" disabled={busy} onClick={close}>
            {t('modules.common.cancel')}
          </Button>
          <Button
            variant={danger ? 'destructive' : 'default'}
            disabled={!reason.trim() || busy}
            onClick={() => onConfirm(reason.trim())}
          >
            {busy && <Loader2 className="mr-2 size-4 animate-spin" />}
            {confirm}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
