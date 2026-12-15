import { Link } from '@tanstack/react-router'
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
import { Chip, type Tone } from '@/modules/common/components/status-chip'
import { dmy, kip, todayIso } from '@/modules/common/model/constants'
import { Button } from '@/shared/components/ui/button'
import { Input } from '@/shared/components/ui/input'
import { Textarea } from '@/shared/components/ui/textarea'
import { useObligationAction } from '../api/queries'
import {
  OBJECTION_TYPES,
  type Objection,
  type ObjectionType,
  type ObligationDetail,
} from '../model/types'

const needsAmount = (t: ObjectionType) => t === 'OBJECTION' || t === 'REDUCTION'

/**
 * "ບັນທຶກຄຳຄັດຄ້ານ / ຂໍຜ່ອນຜັນ" (OBJ-1): what the company asks — dispute the amount, waive it,
 * reduce it, or more time — and why. It goes to inspection → the head for a decision.
 */
export function ObjectionForm({
  o,
  onDone,
}: {
  o: ObligationDetail
  onDone: () => void
}) {
  const { t } = useTranslation()
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.objections',
  })
  const act = useObligationAction(o.id)
  const [type, setType] = useState<ObjectionType>('REDUCTION')
  const [reason, setReason] = useState('')
  const [amount, setAmount] = useState('')
  const [due, setDue] = useState('')
  const [error, setError] = useState<string>()

  async function save() {
    const n = Number(amount || 0)
    if (!reason.trim()) return setError(k('reasonRequired'))
    if (needsAmount(type) && (n <= 0 || n > Number(o.balance)))
      return setError(k('amountInvalid'))
    setError(undefined)
    try {
      await act.mutateAsync({
        kind: 'objection',
        body: {
          type,
          reason: reason.trim(),
          ...(needsAmount(type) ? { requested_amount: n } : {}),
          ...(due ? { new_due_date: due } : {}),
        },
      })
      toast.success(k('filed'))
      onDone()
    } catch (e) {
      setError(errorText(e, t('modules.common.loadError')))
    }
  }

  return (
    <div className="space-y-4 rounded-lg border bg-muted/30 p-4">
      <b className="block">{k('formTitle')}</b>
      <FormGrid>
        <Field label={k('type')} htmlFor="ob-type-req">
          <SimpleSelect
            id="ob-type-req"
            value={type}
            onChange={setType}
            options={OBJECTION_TYPES.map((v) => ({
              value: v,
              label: k(`types.${v}`),
            }))}
          />
          <small className="text-muted-foreground">{k(`hint.${type}`)}</small>
        </Field>
        {needsAmount(type) ? (
          <Field label={k('amount')} htmlFor="ob-req-amount">
            <Input
              id="ob-req-amount"
              inputMode="numeric"
              value={amount ? Number(amount).toLocaleString('en-US') : ''}
              onChange={(e) => setAmount(e.target.value.replace(/\D/g, ''))}
            />
            <small className="text-muted-foreground">
              {k('balance', { amount: kip(o.balance) })}
            </small>
          </Field>
        ) : type === 'WAIVER' ? (
          <Field label={k('amount')}>
            <p className="m-0 py-2 font-bold">{kip(o.balance)}</p>
          </Field>
        ) : null}
        <Field label={k('newDueOptional')} htmlFor="ob-req-due">
          <Input
            id="ob-req-due"
            type="date"
            min={todayIso()}
            value={due}
            onChange={(e) => setDue(e.target.value)}
          />
          <small className="text-muted-foreground">
            {k('currentDue', { date: dmy(o.due_date) })}
          </small>
        </Field>
        <Field label={k('reason')} full htmlFor="ob-req-reason">
          <Textarea
            id="ob-req-reason"
            rows={3}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
          />
        </Field>
      </FormGrid>
      <p className="m-0 text-muted-foreground text-sm">
        {k('timeRequest')}{' '}
        <Link
          to="/extensions/new"
          search={{ obligation: o.id }}
          className="font-medium text-primary"
        >
          {k('timeRequestLink')}
        </Link>
      </p>
      {error && <p className="m-0 text-red-600 text-sm">{error}</p>}
      <div className="flex flex-wrap gap-2">
        <Button onClick={save} disabled={act.isPending}>
          {act.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
          {k('submit')}
        </Button>
        <Button variant="outline" onClick={onDone}>
          {k('cancel')}
        </Button>
      </div>
    </div>
  )
}

const TONE: Record<Objection['status'], Tone> = {
  DRAFT: 'muted',
  PENDING: 'warn',
  APPROVED: 'ok',
  RETURNED: 'bad',
  REJECTED: 'bad',
  CANCELLED: 'muted',
}

/** One request: type, what it asks, why, and — once decided — the outcome. */
export function ObjectionSummary({ x }: { x: Objection }) {
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.objections',
  })
  return (
    <div className="space-y-1 text-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <b>{k(`types.${x.type}`)}</b>
        <Chip tone={TONE[x.status]}>{k(`status.${x.status}`)}</Chip>
      </div>
      <div className="text-muted-foreground">
        {x.requested_amount && k('asks', { amount: kip(x.requested_amount) })}
        {x.requested_amount && x.new_due_date ? ' · ' : ''}
        {x.new_due_date && k('newDueOn', { date: dmy(x.new_due_date) })}
      </div>
      <p className="m-0">{x.reason}</p>
      {x.status === 'APPROVED' && x.approved_amount && (
        <small className="block text-emerald-700">
          {k('approvedAmount', { amount: kip(x.approved_amount) })}
        </small>
      )}
      {x.decision_note && (
        <small className="block text-muted-foreground">
          {k('decisionNote', { note: x.decision_note })}
        </small>
      )}
      <small className="block text-muted-foreground">
        {dmy(x.created_at.slice(0, 10))}
        {x.decided_at ? ` → ${dmy(x.decided_at.slice(0, 10))}` : ''}
      </small>
    </div>
  )
}
