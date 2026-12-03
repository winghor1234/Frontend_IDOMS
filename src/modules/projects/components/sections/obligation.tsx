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
import { usePutSchedule } from '../../api/queries'
import {
  CALC_METHODS,
  FREQUENCIES,
  NOTIFY_CHANNELS,
  NOTIFY_DAYS,
  PAY_CHANNELS,
  type ProjectSchedule,
} from '../../model/types'
import { Actions, type SectionProps } from './shared'

type Channel = ProjectSchedule['notify_channels'][number]

/** Section 5 — ພັນທະ ແລະການແຈ້ງເຕືອນ (prototype section 5: cycle, calc, payment, reminders). */
export function ObligationSection({ project, onDone }: SectionProps) {
  const { t } = useTranslation()
  const s = project.schedule
  const [frequency, setFrequency] = useState(s?.frequency ?? 'MONTHLY')
  const [calc, setCalc] = useState(s?.calc_method ?? 'AUTO')
  const [payChannel, setPayChannel] = useState(
    s?.pay_channel ?? 'BANK_TRANSFER'
  )
  const [notifyDays, setNotifyDays] = useState(s?.notify_days ?? 15)
  const [channels, setChannels] = useState<Channel[]>(
    s?.notify_channels.length ? s.notify_channels : ['EMAIL']
  )
  const [error, setError] = useState<string>()
  const put = usePutSchedule(project.id)
  const k = (x: string) => t(`modules.projects.schedule.${x}`)

  const toggle = (c: Channel) =>
    setChannels((cur) =>
      cur.includes(c) ? cur.filter((x) => x !== c) : [...cur, c]
    )

  async function save() {
    if (!channels.length) return setError(k('channelRequired'))
    setError(undefined)
    try {
      await put.mutateAsync({
        frequency,
        calc_method: calc,
        pay_channel: payChannel,
        notify_days: notifyDays,
        notify_channels: channels,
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
        {/* Dropdowns, as the prototype's section 5 (`sel('cycle' …)`, `sel('calc' …)` …). */}
        <Field label={k('frequency')} htmlFor="o-cycle">
          <SimpleSelect
            id="o-cycle"
            value={frequency}
            onChange={setFrequency}
            options={FREQUENCIES.map((v) => ({
              value: v,
              label: k(`freq.${v}`),
            }))}
          />
        </Field>
        <Field label={k('calcMethod')} htmlFor="o-calc">
          <SimpleSelect
            id="o-calc"
            value={calc}
            onChange={setCalc}
            options={CALC_METHODS.map((v) => ({
              value: v,
              label: k(`calc.${v}`),
            }))}
          />
        </Field>
        <Field label={k('payChannel')} htmlFor="o-pay">
          <SimpleSelect
            id="o-pay"
            value={payChannel}
            onChange={setPayChannel}
            options={PAY_CHANNELS.map((v) => ({
              value: v,
              label: k(`channel.${v}`),
            }))}
          />
        </Field>
        <Field label={k('notifyDays')} htmlFor="o-nd">
          <SimpleSelect
            id="o-nd"
            value={String(notifyDays)}
            onChange={(v) => setNotifyDays(Number(v) as typeof notifyDays)}
            options={NOTIFY_DAYS.map((v) => ({
              value: String(v),
              label: String(v),
            }))}
          />
        </Field>
        <Pills
          label={k('notifyChannels')}
          value={channels}
          onChange={toggle}
          options={NOTIFY_CHANNELS.map((v) => ({
            value: v,
            label: k(`notify.${v}`),
          }))}
        />
      </FormGrid>
      <Actions busy={put.isPending} onSave={save} error={error} />
    </>
  )
}
