import { useTranslation } from 'react-i18next'

import { dmy, kip } from '@/modules/common/model/constants'
import type { ExtensionForm } from '../hooks/use-extension-form'
import { installmentPlan, usesParts } from '../model/extension.rules'

/** Aside "ສະຫຼຸບຄຳຮ້ອງ": business, amount, type, dates and the split plan as it would be. */
export function ExtensionSummary({ form }: { form: ExtensionForm }) {
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.extensions',
  })
  const { values, picked, extraDays } = form
  const plan =
    picked && usesParts(values.type) && extraDays !== null && extraDays > 0
      ? installmentPlan(Number(picked.balance), values.parts, values.newDue)
      : []
  const rows: [string, string][] = [
    [k('form.company'), picked?.company ?? '—'],
    [k('form.amount'), picked ? kip(picked.balance) : '—'],
    [k('form.typeLabel'), k(`type.${values.type}`)],
    [k('form.from'), picked ? dmy(picked.due_date) : '—'],
    [k('form.newDue'), values.newDue ? dmy(values.newDue) : '—'],
    [
      k('form.added'),
      extraDays !== null && extraDays > 0
        ? k('form.days', { n: extraDays })
        : '—',
    ],
  ]
  return (
    <aside className="space-y-3 rounded-lg border bg-card p-5 lg:sticky lg:top-4">
      <h2 className="m-0 font-bold text-base">{k('form.summary')}</h2>
      <dl className="m-0 space-y-2 text-sm">
        {rows.map(([label, value]) => (
          <div key={label} className="flex justify-between gap-3">
            <dt className="text-muted-foreground">{label}</dt>
            <dd className="m-0 text-right font-medium">{value}</dd>
          </div>
        ))}
      </dl>
      {plan.length > 0 && (
        <div className="space-y-1 border-t pt-3 text-sm">
          <h3 className="m-0 font-semibold">{k('detail.planTitle')}</h3>
          {plan.map((p) => (
            <div key={p.no} className="flex justify-between gap-2">
              <span>
                {k('detail.part', { n: p.no })} · {dmy(p.due)}
              </span>
              <span className="tabular-nums">{kip(p.amount)}</span>
            </div>
          ))}
        </div>
      )}
    </aside>
  )
}
