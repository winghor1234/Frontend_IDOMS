import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Field } from '@/modules/common/components/field'
import { Button } from '@/shared/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/shared/components/ui/dialog'
import { Textarea } from '@/shared/components/ui/textarea'
import type { Member } from '../model/types'
import { displayName } from '../model/users.rules'

const MIN_REASON = 3

/** "ລະງັບບັນຊີ X?" — a reason is required (the backend refuses without one). */
export function SuspendDialog({
  member,
  busy,
  onCancel,
  onConfirm,
}: {
  member: Member | null
  busy: boolean
  onCancel: () => void
  onConfirm: (reason: string) => void
}) {
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.users.suspendDialog',
  })
  const [reason, setReason] = useState('')
  const [tried, setTried] = useState(false)
  const short = reason.trim().length < MIN_REASON
  const close = () => {
    setReason('')
    setTried(false)
    onCancel()
  }
  return (
    <Dialog open={Boolean(member)} onOpenChange={(o) => !o && close()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            {k('title', { name: member ? displayName(member) : '' })}
          </DialogTitle>
          <DialogDescription>{k('text')}</DialogDescription>
        </DialogHeader>
        <Field label={`${k('reason')} *`} htmlFor="suspend-reason">
          <Textarea
            id="suspend-reason"
            value={reason}
            maxLength={500}
            aria-invalid={tried && short}
            onChange={(e) => setReason(e.target.value)}
          />
          {tried && short && (
            <span role="alert" className="text-(--tone-bad) text-xs">
              {k('needReason')}
            </span>
          )}
        </Field>
        <DialogFooter>
          <Button variant="outline" onClick={close}>
            {k('cancel')}
          </Button>
          <Button
            variant="destructive"
            disabled={busy}
            onClick={() => {
              if (short) return setTried(true)
              onConfirm(reason.trim())
              setReason('')
              setTried(false)
            }}
          >
            {k('action')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
