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

/** "ປິດໃຊ້ງານ …ບໍ?" — the design's deactivate dialog; the reason is required. */
export function SuspendDialog({
  name,
  busy,
  onCancel,
  onConfirm,
}: {
  /** The business being switched off; null = closed. */
  name: string | null
  busy: boolean
  onCancel: () => void
  onConfirm: (reason: string) => void
}) {
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.projects.suspend',
  })
  const [reason, setReason] = useState('')
  const [tried, setTried] = useState(false)
  const missing = tried && !reason.trim()

  function close() {
    setReason('')
    setTried(false)
    onCancel()
  }

  return (
    <Dialog open={name !== null} onOpenChange={(o) => !o && close()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{k('title', { name })}</DialogTitle>
          <DialogDescription>{k('text')}</DialogDescription>
        </DialogHeader>
        <div className="space-y-1.5">
          <Label htmlFor="suspend-reason" className="font-semibold">
            {k('reason')} *
          </Label>
          <Textarea
            id="suspend-reason"
            rows={3}
            aria-invalid={missing}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
          />
          {missing && (
            <p className="m-0 text-red-600 text-xs">{k('reasonRequired')}</p>
          )}
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={close}>
            {k('cancel')}
          </Button>
          <Button
            variant="destructive"
            disabled={busy}
            onClick={() => {
              setTried(true)
              if (reason.trim()) onConfirm(reason.trim())
            }}
          >
            {busy && <Loader2 className="mr-2 size-4 animate-spin" />}
            {k('confirm')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
