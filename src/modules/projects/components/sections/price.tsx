import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'

import { cn } from '@/core/utils/cn'
import { errorText } from '@/modules/common/api/errors'
import { Field, FormGrid } from '@/modules/common/components/field'
import { Pills } from '@/modules/common/components/pills'
import { kip } from '@/modules/common/model/constants'
import { Input } from '@/shared/components/ui/input'
import { usePutSchedule } from '../../api/queries'
import {
  BANKS,
  LOCKED_METHOD,
  PAY_METHODS,
  PLAN_MONTHS,
} from '../../model/types'
import { Actions, type SectionProps } from './shared'

/** Section 7 — ລາຄາ ແລະວິທີຊຳລະ (prototype `priceCard`: monthly amount, 1/6/12-month plan, cash/online + bank). */
export function PriceSection({ project, onDone }: SectionProps) {
  const { t } = useTranslation()
  const s = project.schedule
  const [amount, setAmount] = useState(
    s && s.amount !== '0' ? s.amount : '5000000'
  )
  const [plan, setPlan] = useState(s?.plan_months ?? 1)
  // Section 5 fixes the method: bank transfer → online, cash → cash; TaxRIS leaves it free.
  const locked = s?.pay_channel ? LOCKED_METHOD[s.pay_channel] : undefined
  const [chosen, setMethod] = useState(s?.pay_method ?? 'CASH')
  const method = locked ?? chosen
  const [bank, setBank] = useState(s?.bank ?? 'BCEL')
  const [error, setError] = useState<string>()
  const put = usePutSchedule(project.id)
  const k = (x: string) => t(`modules.projects.schedule.${x}`)
  const monthly = Number(amount || 0)

  async function save() {
    if (monthly <= 0) return setError(k('amountRequired'))
    setError(undefined)
    try {
      await put.mutateAsync({
        amount: monthly,
        plan_months: plan,
        pay_method: method,
        bank: method === 'ONLINE' ? bank : null,
      })
      toast.success(t('modules.common.saved'))
      onDone()
    } catch (e) {
      setError(errorText(e, t('modules.common.loadError')))
    }
  }

  return (
    <>
      <FormGrid>
        <Field label={k('amount')} full htmlFor="p-amount">
          <Input
            id="p-amount"
            inputMode="numeric"
            value={amount ? Number(amount).toLocaleString('en-US') : ''}
            onChange={(e) => setAmount(e.target.value.replace(/\D/g, ''))}
          />
        </Field>
        <div className="grid grid-cols-3 gap-2.5 sm:col-span-2">
          {PLAN_MONTHS.map((m) => (
            <button
              key={m}
              type="button"
              aria-pressed={plan === m}
              onClick={() => setPlan(m)}
              className={cn(
                'rounded-xl border bg-background p-3 text-left transition hover:-translate-y-0.5 hover:shadow-sm',
                plan === m && 'border-2 border-primary'
              )}
            >
              <span className="block text-muted-foreground text-xs">
                {k(`plan.${m}`)}
              </span>
              <b className="block text-primary text-lg leading-snug">
                {kip(monthly * m)}
              </b>
              <span className="block text-muted-foreground text-xs">
                {t('modules.projects.schedule.months', { count: m })}
              </span>
            </button>
          ))}
        </div>
        <Pills
          label={k('payMethod')}
          value={method}
          onChange={setMethod}
          disabled={Boolean(locked)}
          hint={locked ? k(`lockedBy.${s?.pay_channel}`) : undefined}
          options={PAY_METHODS.map((v) => ({
            value: v,
            label: k(`method.${v}`),
          }))}
        />
        {method === 'ONLINE' && (
          <Pills
            label={k('bank')}
            value={bank}
            onChange={setBank}
            options={BANKS.map((v) => ({
              value: v,
              label: v.replace('_', ' '),
            }))}
          />
        )}
      </FormGrid>
      <Actions busy={put.isPending} onSave={save} error={error} />
    </>
  )
}
