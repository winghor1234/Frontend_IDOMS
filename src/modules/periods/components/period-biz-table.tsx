import { Link } from '@tanstack/react-router'
import { FileText } from 'lucide-react'
import { useTranslation } from 'react-i18next'

import { NoResults } from '@/modules/common/components/no-results'
import { dmy, kip } from '@/modules/common/model/constants'
import { ObligationStatusChip } from '@/modules/obligations/components/obligation-status-chip'
import type { PeriodObligation } from '../model/types'

/** "ໜ່ວຍທຸລະກິດໃນງວດ": each obligation, its original due date and a requested / granted new one. */
export function PeriodBizTable({ rows }: { rows: PeriodObligation[] }) {
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.periods.detail',
  })
  if (!rows.length)
    return (
      <NoResults icon={FileText} title={k('noBiz')} text={k('noBizHint')} />
    )
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[620px] text-sm">
        <thead className="border-b text-left text-muted-foreground text-xs">
          <tr>
            <th className="px-4 py-2 font-medium">{k('business')}</th>
            <th className="px-4 py-2 font-medium">{k('origDue')}</th>
            <th className="px-4 py-2 font-medium">{k('newDue')}</th>
            <th className="px-4 py-2 font-medium">{k('state')}</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((o) => (
            <tr key={o.id} className="border-b last:border-b-0">
              <td className="px-4 py-3">
                <Link
                  to="/obligations/$obligationId"
                  params={{ obligationId: o.id }}
                  className="font-medium text-primary"
                >
                  {o.company}
                </Link>
                <small className="block text-muted-foreground tabular-nums">
                  {o.code} · {kip(o.amount)}
                </small>
              </td>
              <td className="px-4 py-3 tabular-nums">{dmy(o.due_date)}</td>
              <td className="px-4 py-3 tabular-nums">{dmy(o.revised_due)}</td>
              <td className="px-4 py-3">
                <ObligationStatusChip status={o.status} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
