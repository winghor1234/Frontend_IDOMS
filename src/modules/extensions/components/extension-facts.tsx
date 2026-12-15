import { useTranslation } from 'react-i18next'

import { KpiCard } from '@/modules/common/components/kpi-card'
import { dmy, kip } from '@/modules/common/model/constants'
import type { ExtensionDetail } from '../model/types'

/** The three tiles of the detail (design `Per_ExtensionDetail`): old date, asked date, amount. */
export function ExtensionFacts({ x }: { x: ExtensionDetail }) {
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.extensions.detail',
  })
  const toLabel =
    x.tab === 'APPROVED'
      ? 'toApproved'
      : x.tab === 'REJECTED'
        ? 'toRejected'
        : 'toAsked'
  return (
    <div className="grid gap-3 sm:grid-cols-3">
      <KpiCard
        label={k('from')}
        tone="ink"
        value={x.from_due_date ? dmy(x.from_due_date) : '—'}
      />
      <KpiCard
        label={k(toLabel)}
        tone={x.tab === 'REJECTED' ? 'bad' : 'accent'}
        highlight
        value={x.new_due_date ? dmy(x.new_due_date) : '—'}
        note={
          x.extra_days === null ? undefined : k('added', { n: x.extra_days })
        }
      />
      <KpiCard
        label={k('amount')}
        tone="ink"
        value={kip(x.amount)}
        note={x.installments ? k('plan', { n: x.installments }) : k('once')}
      />
    </div>
  )
}
