import { Link } from '@tanstack/react-router'
import { Loader2 } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'

import { useCan } from '@/core/permissions/permission-hooks'
import { errorText } from '@/modules/common/api/errors'
import {
  Field,
  FormGrid,
  SimpleSelect,
} from '@/modules/common/components/field'
import { dmy, kip } from '@/modules/common/model/constants'
import { Button } from '@/shared/components/ui/button'
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/shared/components/ui/card'
import { Input } from '@/shared/components/ui/input'
import { useObligationTypesQuery, useUpdateObligation } from '../api/queries'
import type { ObligationDetail } from '../model/types'

/** Right column (`ລາຍລະອຽດ`): read-only `dl`, or an edit form while DRAFT / RETURNED. */
export function DetailsCard({ o }: { o: ObligationDetail }) {
  const { t } = useTranslation()
  const canEdit = useCan('obligations.manage') && o.editable
  const [editing, setEditing] = useState(false)
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.obligations.details',
  })

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between space-y-0">
        <CardTitle className="text-base">{k('title')}</CardTitle>
        {canEdit && !editing && (
          <Button size="sm" variant="outline" onClick={() => setEditing(true)}>
            {k('edit')}
          </Button>
        )}
      </CardHeader>
      <CardContent>
        {editing ? (
          <EditForm o={o} onDone={() => setEditing(false)} />
        ) : (
          <dl className="m-0 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 text-sm">
            <dt className="text-muted-foreground">{k('amount')}</dt>
            <dd className="m-0 text-right font-bold">{kip(o.amount)}</dd>
            {o.balance !== o.amount && (
              <>
                <dt className="text-muted-foreground">{k('balance')}</dt>
                <dd className="m-0 text-right">{kip(o.balance)}</dd>
              </>
            )}
            {o.waived_total !== '0' && (
              <>
                <dt className="text-muted-foreground">{k('waived')}</dt>
                <dd className="m-0 text-right">{kip(o.waived_total)}</dd>
              </>
            )}
            <dt className="text-muted-foreground">{k('due')}</dt>
            <dd className="m-0 text-right">
              {dmy(o.due_date)}
              {o.overdue && (
                <small className="ml-1 text-red-600">
                  {t('modules.obligations.overdue')}
                </small>
              )}
            </dd>
            <dt className="text-muted-foreground">{k('type')}</dt>
            <dd className="m-0 text-right">{o.type.name}</dd>
            <dt className="text-muted-foreground">{k('period')}</dt>
            <dd className="m-0 text-right">
              {dmy(o.period_start)} – {dmy(o.period_end)}
            </dd>
            <dt className="text-muted-foreground">{k('project')}</dt>
            <dd className="m-0 text-right">
              <Link
                to="/projects/$projectId"
                params={{ projectId: o.project.id }}
                className="text-primary"
              >
                {o.project.code} {o.project.name}
              </Link>
            </dd>
            <dt className="text-muted-foreground">{k('tin')}</dt>
            <dd className="m-0 text-right">{o.company.tin}</dd>
            {o.note && (
              <>
                <dt className="text-muted-foreground">{k('note')}</dt>
                <dd className="m-0 text-right">{o.note}</dd>
              </>
            )}
          </dl>
        )}
      </CardContent>
    </Card>
  )
}

function EditForm({ o, onDone }: { o: ObligationDetail; onDone: () => void }) {
  const { t } = useTranslation()
  const types = useObligationTypesQuery()
  const update = useUpdateObligation(o.id)
  const [amount, setAmount] = useState(o.amount === '0' ? '' : o.amount)
  const [due, setDue] = useState(o.due_date)
  const [typeId, setTypeId] = useState(o.type.id)
  const [periodStart, setPeriodStart] = useState(o.period_start)
  const [periodEnd, setPeriodEnd] = useState(o.period_end)
  const [note, setNote] = useState(o.note ?? '')
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.obligations.details',
  })

  async function save() {
    try {
      await update.mutateAsync({
        amount: Number(amount.replace(/\D/g, '') || 0),
        due_date: due,
        obligation_type_id: typeId,
        period_start: periodStart,
        period_end: periodEnd,
        note: note.trim() || null,
      })
      toast.success(t('modules.obligations.action.done'))
      onDone()
    } catch (e) {
      toast.error(errorText(e, t('modules.common.loadError')))
    }
  }

  return (
    <div className="space-y-4">
      <FormGrid>
        <Field label={`${k('amount')} (₭)`} full htmlFor="ob-amount">
          <Input
            id="ob-amount"
            inputMode="numeric"
            value={amount ? Number(amount).toLocaleString('en-US') : ''}
            onChange={(e) => setAmount(e.target.value.replace(/\D/g, ''))}
          />
        </Field>
        <Field label={k('type')} htmlFor="ob-type">
          <SimpleSelect
            id="ob-type"
            value={typeId}
            onChange={setTypeId}
            options={(types.data?.items ?? []).map((ty) => ({
              value: ty.id,
              label: ty.name,
            }))}
          />
        </Field>
        <Field label={k('due')} htmlFor="ob-due">
          <Input
            id="ob-due"
            type="date"
            value={due}
            onChange={(e) => setDue(e.target.value)}
          />
        </Field>
        <Field label={`${k('period')} (1)`} htmlFor="ob-ps">
          <Input
            id="ob-ps"
            type="date"
            value={periodStart}
            onChange={(e) => setPeriodStart(e.target.value)}
          />
        </Field>
        <Field label={`${k('period')} (2)`} htmlFor="ob-pe">
          <Input
            id="ob-pe"
            type="date"
            value={periodEnd}
            onChange={(e) => setPeriodEnd(e.target.value)}
          />
        </Field>
        <Field label={k('note')} full htmlFor="ob-note">
          <Input
            id="ob-note"
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />
        </Field>
      </FormGrid>
      <div className="flex gap-2">
        <Button onClick={save} disabled={update.isPending}>
          {update.isPending && (
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          )}
          {k('save')}
        </Button>
        <Button variant="outline" onClick={onDone}>
          {k('cancel')}
        </Button>
      </div>
    </div>
  )
}
