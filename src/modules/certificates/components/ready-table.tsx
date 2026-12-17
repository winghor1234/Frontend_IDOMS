import { Link } from '@tanstack/react-router'
import { Award } from 'lucide-react'
import { useTranslation } from 'react-i18next'

import { dmy, kip } from '@/modules/common/model/constants'
import { Button } from '@/shared/components/ui/button'
import type { CertificateReadyItem } from '../model/types'

const th = 'px-4 py-2 font-medium'
const td = 'px-4 py-3'

/** "ພ້ອມອອກໃບຢັ້ງຢືນ": closed obligations with their receipt and the issue button. */
export function ReadyTable({
  items,
  canIssue,
  onIssue,
}: {
  items: CertificateReadyItem[]
  canIssue: boolean
  onIssue: (o: CertificateReadyItem) => void
}) {
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.certificates',
  })
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[820px] text-sm">
        <thead className="border-b text-left text-muted-foreground text-xs">
          <tr>
            <th className={th}>{k('table.payer')}</th>
            <th className={th}>{k('table.obligation')}</th>
            <th className={th}>{k('table.receipt')}</th>
            <th className={th}>{k('table.closed')}</th>
            <th className={`${th} text-right`}>{k('table.amount')}</th>
            <th className={th}>
              <span className="sr-only">{k('table.actions')}</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {items.map((o) => (
            <tr key={o.id} className="border-b last:border-b-0">
              <td className={td}>
                <span className="block font-semibold">{o.company.name}</span>
                <span className="text-muted-foreground text-xs">
                  TIN {o.company.tin}
                </span>
              </td>
              <td className={`${td} tabular-nums`}>
                <Link
                  to="/obligations/$obligationId"
                  params={{ obligationId: o.id }}
                  className="text-primary"
                >
                  {o.code}
                </Link>
              </td>
              <td className={`${td} tabular-nums`}>
                {o.receipts.length === 0
                  ? '—'
                  : o.receipts.map((r) => (
                      <Link
                        key={r.payment_id}
                        to="/finance/receipts/$paymentId"
                        params={{ paymentId: r.payment_id }}
                        className="block text-primary"
                      >
                        {r.no}
                      </Link>
                    ))}
              </td>
              <td className={`${td} tabular-nums`}>
                {o.closed_at ? dmy(o.closed_at.slice(0, 10)) : '—'}
              </td>
              <td className={`${td} text-right font-semibold tabular-nums`}>
                {kip(o.amount)}
              </td>
              <td className={`${td} text-right`}>
                <Button
                  size="sm"
                  disabled={!canIssue}
                  onClick={() => onIssue(o)}
                >
                  <Award className="mr-1.5 size-4" />
                  {k('issue')}
                </Button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
