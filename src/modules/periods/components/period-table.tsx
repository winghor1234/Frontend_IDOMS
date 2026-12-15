import { Link } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'

import { dmy, todayIso } from '@/modules/common/model/constants'
import { Button } from '@/shared/components/ui/button'
import { paidPct, timeLeft } from '../model/period.rules'
import type { PeriodListItem } from '../model/types'
import { PaidBar } from './paid-bar'
import { PeriodStatusChip } from './period-status-chip'

/** The period list (design `Per` list): name + code + cycle, due, time, paid x / N, status. */
export function PeriodTable({ rows }: { rows: PeriodListItem[] }) {
  const { t: k } = useTranslation(undefined, { keyPrefix: 'modules.periods' })
  const today = todayIso()
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[760px] text-sm">
        <thead className="border-b text-left text-muted-foreground text-xs">
          <tr>
            <th className="px-4 py-2 font-medium">{k('col.period')}</th>
            <th className="px-4 py-2 font-medium">{k('col.due')}</th>
            <th className="px-4 py-2 font-medium">{k('col.time')}</th>
            <th className="px-4 py-2 font-medium">{k('col.paid')}</th>
            <th className="px-4 py-2 font-medium">{k('col.status')}</th>
            <th className="px-4 py-2 font-medium">
              <span className="sr-only">{k('col.open')}</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((p) => {
            const time = timeLeft(p, today)
            const pct = paidPct(p)
            return (
              <tr key={p.id} className="border-b last:border-b-0">
                <td className="px-4 py-3">
                  <Link
                    to="/periods/$periodId"
                    params={{ periodId: p.id }}
                    className="font-medium text-primary"
                  >
                    {p.name}
                  </Link>
                  <small className="block text-muted-foreground">
                    <span className="font-mono">{p.code}</span> ·{' '}
                    {k(`cycle.${p.frequency}`)}
                  </small>
                </td>
                <td className="px-4 py-3 tabular-nums">{dmy(p.due_date)}</td>
                <td className={`px-4 py-3 ${time.tone}`}>
                  {k(`time.${time.kind}`, { n: time.days })}
                </td>
                <td className="min-w-[160px] px-4 py-3">
                  <small className="block tabular-nums">
                    {k('paidOf', { paid: p.paid, covered: p.covered })}
                  </small>
                  <PaidBar pct={pct} status={p.status} label={k('col.paid')} />
                </td>
                <td className="px-4 py-3">
                  <PeriodStatusChip status={p.status} />
                </td>
                <td className="px-4 py-3 text-right">
                  <Button asChild variant="outline" size="sm">
                    <Link to="/periods/$periodId" params={{ periodId: p.id }}>
                      {k('view')}
                    </Link>
                  </Button>
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
