import { useTranslation } from 'react-i18next'

import { dmy, kip } from '@/modules/common/model/constants'
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/shared/components/ui/card'
import { installmentPlan } from '../model/extension.rules'

/** ແຜນແບ່ງຊຳລະ: equal monthly parts that end on the asked date. */
export function InstallmentPlanCard({
  amount,
  parts,
  lastDue,
}: {
  amount: number
  parts: number
  lastDue: string
}) {
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.extensions.detail',
  })
  const plan = installmentPlan(amount, parts, lastDue)
  if (!plan.length) return null
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">{k('planTitle')}</CardTitle>
      </CardHeader>
      <CardContent>
        <ul className="m-0 list-none divide-y p-0 text-sm">
          {plan.map((p) => (
            <li key={p.no} className="flex justify-between gap-2 py-2">
              <span>
                {k('part', { n: p.no })} · {dmy(p.due)}
              </span>
              <strong className="tabular-nums">{kip(p.amount)}</strong>
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  )
}
