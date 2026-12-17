import { Loader2 } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'

import { errorText } from '@/modules/common/api/errors'
import { Button } from '@/shared/components/ui/button'
import { Checkbox } from '@/shared/components/ui/checkbox'
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/shared/components/ui/dialog'
import { Input } from '@/shared/components/ui/input'
import { Label } from '@/shared/components/ui/label'
import { useFixRecipient } from '../api/queries'
import { addressFits } from '../model/messaging.rules'
import type { Message } from '../model/types'

/** "ແກ້ຂໍ້ມູນຜູ້ຮັບ": a new phone / email (optionally saved to the business), then send again. */
export function FixRecipientDialog({
  message,
  onClose,
}: {
  message: Message | null
  onClose: () => void
}) {
  const { t } = useTranslation()
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.messaging',
  })
  const fix = useFixRecipient()
  const [address, setAddress] = useState('')
  const [save, setSave] = useState(true)
  const [tried, setTried] = useState(false)

  if (!message) return null
  const valid = addressFits(message.channel, address)

  async function submit() {
    setTried(true)
    if (!message || !valid) return
    try {
      await fix.mutateAsync({
        id: message.id,
        address: address.trim(),
        saveToCompany: save,
      })
      toast.success(k('detail.retried', { count: 1 }))
      onClose()
    } catch (e) {
      toast.error(errorText(e, t('modules.common.loadError')))
    }
  }

  return (
    <Dialog open onOpenChange={(o) => !o && !fix.isPending && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{k('fix.title')}</DialogTitle>
        </DialogHeader>
        <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
          <dt className="text-muted-foreground">{k('detail.recipient')}</dt>
          <dd className="m-0">{message.recipient_name}</dd>
          <dt className="text-muted-foreground">{k('fix.old')}</dt>
          <dd className="m-0">{message.address || '—'}</dd>
        </dl>
        <div className="space-y-1.5">
          <Label htmlFor="fix-address" className="font-semibold">
            {k('fix.label')} *
          </Label>
          <Input
            id="fix-address"
            value={address}
            aria-invalid={tried && !valid}
            onChange={(e) => setAddress(e.target.value)}
            placeholder={
              message.channel === 'SMS' ? '020 5555 1234' : 'name@example.la'
            }
          />
          {tried && !valid && (
            <small className="text-destructive">
              {k(
                message.channel === 'SMS'
                  ? 'fix.invalidSms'
                  : 'fix.invalidEmail'
              )}
            </small>
          )}
        </div>
        {message.company_id && (
          <Label className="flex items-center gap-2 font-normal">
            <Checkbox
              checked={save}
              onCheckedChange={(v) => setSave(v === true)}
            />
            {k('fix.save')}
          </Label>
        )}
        <DialogFooter>
          <Button variant="outline" disabled={fix.isPending} onClick={onClose}>
            {t('modules.common.cancel')}
          </Button>
          <Button disabled={fix.isPending} onClick={submit}>
            {fix.isPending && <Loader2 className="mr-2 size-4 animate-spin" />}
            {k('fix.submit')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
