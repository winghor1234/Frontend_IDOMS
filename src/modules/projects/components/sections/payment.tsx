import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { cn } from '@/core/utils/cn'
import { Field } from '@/modules/common/components/field'
import { Pills } from '@/modules/common/components/pills'
import { kip } from '@/modules/common/model/constants'
import { Input } from '@/shared/components/ui/input'
import { usePutSchedule } from '../../api/queries'
import {
  BANKS,
  CALC_METHODS,
  FREQUENCIES,
  PAY_CHANNELS,
  PLAN_MONTHS,
} from '../../model/types'
import { req, SectionForm, type SectionProps, useSectionSave } from './shared'

/**
 * 5. ພັນທະ ແລະການຊຳລະ — set once, used by obligations and finance: monthly amount, how it is
 * worked out, the obligation cycle, the prepayment plan, the channel (+ bank). The server
 * derives cash / online from the channel.
 */
export function PaymentSection({ project, formId, onSaved }: SectionProps) {
  const { t } = useTranslation()
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.projects.schedule',
  })
  const s = project.schedule
  const [amount, setAmount] = useState(s && s.amount !== '0' ? s.amount : '')
  const [calc, setCalc] = useState(s?.calc_method ?? 'AUTO')
  const [frequency, setFrequency] = useState(s?.frequency ?? 'MONTHLY')
  const [plan, setPlan] = useState(s?.plan_months ?? 1)
  const [channel, setChannel] = useState(s?.pay_channel ?? 'BANK_TRANSFER')
  const [bank, setBank] = useState(s?.bank ?? 'BCEL')
  const put = usePutSchedule(project.id)
  const { error, fail, run } = useSectionSave(onSaved)
  const monthly = Number(amount || 0)

  function save() {
    if (monthly <= 0) return fail(k('amountRequired'))
    return run(() =>
      put.mutateAsync({
        amount: monthly,
        calc_method: calc,
        frequency,
        plan_months: plan,
        pay_channel: channel,
        bank: channel === 'BANK_TRANSFER' ? bank : null,
      })
    )
  }

  return (
    <SectionForm id={formId} onSubmit={save} error={error}>
      <Field label={req(k('amount'))} full htmlFor="p-amount">
        <Input
          id="p-amount"
          inputMode="numeric"
          value={amount ? Number(amount).toLocaleString('en-US') : ''}
          onChange={(e) => setAmount(e.target.value.replace(/\D/g, ''))}
        />
        {monthly > 0 && (
          <p className="m-0 text-muted-foreground text-xs">
            {k('perMonth', { amount: kip(monthly) })}
          </p>
        )}
      </Field>
      <div
        title="ຟັງຊັນນີ້ພຽງເເຕ່ສະເເດງຍັງບໍ່ທັນຖືກໃຊ້ງານ"
        style={{ cursor: 'not-allowed' }}
      >
        <div style={{ pointerEvents: 'none' }}>
          <Pills
            label={k('calcMethod')}
            value={calc}
            onChange={setCalc}
            options={CALC_METHODS.map((v) => ({
              value: v,
              label: k(`calc.${v}`),
            }))}
            disabled
          />
        </div>
      </div>
      <Pills
        label={k('frequency')}
        value={frequency}
        onChange={setFrequency}
        options={FREQUENCIES.map((v) => ({ value: v, label: k(`freq.${v}`) }))}
      />
      <div
        title="ຟັງຊັນນີ້ພຽງເເຕ່ສະເເດງຍັງບໍ່ທັນຖືກໃຊ້ງານ"
        style={{ cursor: 'not-allowed' }}
      >
        <div style={{ pointerEvents: 'none' }}>
          <fieldset
            disabled
            className="m-0 space-y-2 border-0 p-0 sm:col-span-2"
          >
            <legend className="mb-2 p-0 font-bold text-sm">
              {k('plan.label')}
            </legend>
            <div className="grid grid-cols-3 gap-2.5">
              {PLAN_MONTHS.map((m) => (
                <button
                  key={m}
                  type="button"
                  aria-pressed={plan === m}
                  onClick={() => setPlan(m)}
                  className={cn(
                    'rounded-lg border bg-background p-3 text-left',
                    plan === m && 'border-2 border-primary'
                  )}
                >
                  <span className="block text-muted-foreground text-xs">
                    {k(`plan.${m}`)}
                  </span>
                  <b className="block text-lg text-primary leading-snug">
                    {kip(monthly * m)}
                  </b>
                  <span className="block text-muted-foreground text-xs">
                    {t('modules.projects.schedule.months', { count: m })}
                  </span>
                </button>
              ))}
            </div>
          </fieldset>
        </div>
      </div>

      <Pills
        label={k('payChannel')}
        value={channel}
        onChange={setChannel}
        options={PAY_CHANNELS.map((v) => ({
          value: v,
          label: k(`channel.${v}`),
        }))}
      />
      {channel === 'BANK_TRANSFER' && (
        <Pills
          label={k('bank')}
          value={bank}
          onChange={setBank}
          options={BANKS.map((v) => ({ value: v, label: v.replace('_', ' ') }))}
        />
      )}
    </SectionForm>
  )
}
