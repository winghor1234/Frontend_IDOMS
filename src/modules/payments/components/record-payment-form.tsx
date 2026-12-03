import { Loader2 } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { errorText } from '@/modules/common/api/errors'
import {
  Field,
  FormGrid,
  SimpleSelect,
} from '@/modules/common/components/field'
import { Pills } from '@/modules/common/components/pills'
import { kip, todayIso } from '@/modules/common/model/constants'
import { useObligationAction } from '@/modules/obligations/api/queries'
import type { ObligationDetail } from '@/modules/obligations/model/types'
import { BANKS } from '@/modules/projects/model/types'
import { Button } from '@/shared/components/ui/button'
import { Input } from '@/shared/components/ui/input'
import {
  type BankCode,
  PAYMENT_CHANNELS,
  type PaymentChannel,
} from '../model/types'

/**
 * "ບັນທຶກການຊຳລະ" — what the company paid, for finance to verify. The amount starts at the
 * balance (a smaller amount is a partial payment: the obligation stays open after verify).
 */
export function RecordPaymentForm({
  o,
  onDone,
}: {
  o: ObligationDetail
  onDone: () => void
}) {
  const { t } = useTranslation()
  const act = useObligationAction(o.id)
  const [amount, setAmount] = useState(o.balance)
  const [paidDate, setPaidDate] = useState(todayIso())
  const [channel, setChannel] = useState<PaymentChannel>('BANK_TRANSFER')
  const [bank, setBank] = useState<BankCode>('BCEL')
  const [reference, setReference] = useState('')
  const [note, setNote] = useState('')
  const [error, setError] = useState<string>()
  const k = (s: string, o?: Record<string, unknown>) =>
    t(`modules.finance.record.${s}`, o)

  async function save() {
    const n = Number(amount || 0)
    if (n <= 0 || n > Number(o.balance)) return setError(k('amountInvalid'))
    setError(undefined)
    try {
      await act.mutateAsync({
        kind: 'payment',
        body: {
          amount: n,
          paid_date: paidDate,
          channel,
          bank: channel === 'BANK_TRANSFER' ? bank : null,
          bank_reference: reference.trim() || undefined,
          note: note.trim() || undefined,
        },
      })
      toast.success(t('modules.obligations.action.done'))
      onDone()
    } catch (e) {
      setError(errorText(e, t('modules.common.loadError')))
    }
  }

  return (
    <div className="space-y-4 rounded-lg border bg-muted/30 p-4">
      <b className="block">{k('title')}</b>
      <FormGrid>
        <Field label={k('amount')} htmlFor="pm-amount">
          <Input
            id="pm-amount"
            inputMode="numeric"
            value={amount ? Number(amount).toLocaleString('en-US') : ''}
            onChange={(e) => setAmount(e.target.value.replace(/\D/g, ''))}
          />
          <small className="text-muted-foreground">
            {k('balanceHint', { amount: kip(o.balance) })}
          </small>
        </Field>
        <Field label={k('paidDate')} htmlFor="pm-date">
          <Input
            id="pm-date"
            type="date"
            max={todayIso()}
            value={paidDate}
            onChange={(e) => setPaidDate(e.target.value)}
          />
        </Field>
        <Field label={k('channel')} htmlFor="pm-channel">
          <SimpleSelect
            id="pm-channel"
            value={channel}
            onChange={setChannel}
            options={PAYMENT_CHANNELS.map((c) => ({
              value: c,
              label: t(`modules.finance.channel.${c}`),
            }))}
          />
        </Field>
        <Field label={k('reference')} htmlFor="pm-ref">
          <Input
            id="pm-ref"
            maxLength={64}
            value={reference}
            onChange={(e) => setReference(e.target.value)}
          />
        </Field>
        {channel === 'BANK_TRANSFER' && (
          <Pills
            label={k('bank')}
            value={bank}
            onChange={setBank}
            options={BANKS.map((b) => ({
              value: b,
              label: b.replace('_', ' '),
            }))}
          />
        )}
        <Field label={k('note')} full htmlFor="pm-note">
          <Input
            id="pm-note"
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />
        </Field>
      </FormGrid>
      {error && <p className="m-0 text-red-600 text-sm">{error}</p>}
      <div className="flex flex-wrap gap-2">
        <Button onClick={save} disabled={act.isPending}>
          {act.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
          {k('save')}
        </Button>
        <Button variant="outline" onClick={onDone}>
          {k('cancel')}
        </Button>
      </div>
    </div>
  )
}
