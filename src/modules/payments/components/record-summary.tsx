import { useTranslation } from 'react-i18next'

import { dmy, kip } from '@/modules/common/model/constants'
import type { RecordForm } from '../hooks/use-record-form'
import { cyclesOf } from '../model/finance.rules'

/** Aside "ສະຫຼຸບການຊຳລະ": the obligation's money before and after this payment. */
export function RecordSummary({ form }: { form: RecordForm }) {
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.finance.record',
  })
  const { picked, amount, balance, ahead } = form
  const rows: [string, string][] = [
    [k('sum.payer'), picked?.company ?? '—'],
    [k('sum.obligation'), picked?.code ?? '—'],
    [k('sum.total'), picked ? kip(picked.amount) : '—'],
    [k('sum.paid'), picked ? kip(picked.paid_total) : '—'],
    ...(ahead && picked && balance !== undefined
      ? [
          [
            k('sum.ahead', {
              n: cyclesOf(form.values.months, picked.prepay) - 1,
            }),
            kip(balance - Number(picked.balance)),
          ] as [string, string],
        ]
      : []),
    [k('sum.due'), balance !== undefined ? kip(balance) : '—'],
    [k('sum.now'), amount ? kip(amount) : '—'],
    [
      k('sum.remain'),
      balance !== undefined ? kip(Math.max(0, balance - amount)) : '—',
    ],
  ]
  return (
    <aside className="space-y-3 rounded-lg border bg-card p-5 lg:sticky lg:top-4">
      <h2 className="m-0 font-bold text-base">{k('summary')}</h2>
      <dl className="m-0 space-y-2 text-sm">
        {rows.map(([label, value]) => (
          <div key={label} className="flex justify-between gap-3">
            <dt className="text-muted-foreground">{label}</dt>
            <dd className="m-0 text-right font-medium tabular-nums">{value}</dd>
          </div>
        ))}
      </dl>
      {picked && (
        <small className="text-muted-foreground">
          {k('sum.dueDate', { date: dmy(picked.due_date) })}
        </small>
      )}
    </aside>
  )
}
